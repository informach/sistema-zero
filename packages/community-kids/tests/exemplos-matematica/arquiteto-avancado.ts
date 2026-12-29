/** A segunda conta de cada “Ver exemplo” do Arquiteto · Avançado: contando ou procurando. */
const ate = (n: number, de = 0) => [...Array(n - de + 1).keys()].map((k) => k + de)
const primeiro = (xs: number[], serve: (x: number) => boolean) => xs.find(serve) ?? Number.NaN
const primo = (n: number) => n > 1 && ate(n - 1, 2).every((d) => n % d !== 0)
/** Todas as ordens de uma lista, sem repetir as que ficam iguais. */
const ordens = (letras: string[]): string[] =>
  letras.length < 2
    ? [letras.join('')]
    : [
        ...new Set(
          letras.flatMap((l, k) =>
            ordens(letras.filter((_, j) => j !== k)).map((resto) => l + resto),
          ),
        ),
      ]

export const contas: (() => number | string)[] = [
  // 1.
  () => ordens([...'CASA']).length,
  // 2. Os números de três algarismos, um por um.
  () =>
    ate(998, 100).filter((n) => {
      const a = [...String(n)]
      return n % 2 === 0 && new Set(a).size === 3 && a.every((x) => '012345'.includes(x))
    }).length,
  // 3. Os grupos de 3 entre 9 pessoas; as pessoas 1 e 2 são A e B.
  () =>
    ate(9, 1)
      .flatMap((a) => ate(9, 1).flatMap((b) => ate(9, 1).map((c) => [a, b, c] as const)))
      .filter(([a, b, c]) => a < b && b < c && !(a === 1 && b === 2)).length,
  // 4. A turma em fila: o xadrez no começo, e as damas começam nos 5 últimos do xadrez.
  () =>
    ate(30, 1).filter((aluno) => aluno > 14 && !(aluno > 14 - 5 && aluno <= 14 - 5 + 17)).length,
  // 5. O maior total em que ainda dá para nenhuma caixa ter 4, mais uma.
  () => Math.max(...ate(3).map((cheia) => cheia * 5)) + 1,
  // 6. As faces de um dodecaedro: vértices − arestas + faces = 2, e cada vértice junta 3 faces.
  () => primeiro(ate(100, 1), (arestas) => (2 * arestas) / 3 - arestas + 12 === 2),
  // 7.
  () => primeiro(ate(50, 1), (n) => !primo(n * n + n + 11)),
  // 8. Os quatro casos de verdade e mentira.
  () => {
    const serve = [
      [true, true],
      [true, false],
      [false, true],
      [false, false],
    ].filter(([debinha, dede]) => debinha === !dede && dede === (debinha && dede))
    return serve.length === 1 && serve[0]?.[0] && !serve[0][1] ? 'Debinha' : ''
  },
  // 9. O jogo inteiro: `ganha[n]` diz se quem joga com n palitos ganha.
  () => {
    const ganha = [false]
    for (const n of ate(23, 1)) ganha[n] = ate(Math.min(4, n), 1).some((t) => !ganha[n - t])
    return primeiro(ate(4, 1), (t) => !ganha[23 - t])
  },
  // 10. Todas as situações a que os encontros levam.
  () => {
    const vistas = new Set<string>()
    const fila = [[4, 6, 9]]
    for (let atual = fila.pop(); atual; atual = fila.pop()) {
      const nome = atual.join()
      if (vistas.has(nome)) continue
      vistas.add(nome)
      if (atual.includes(19)) return 'Sim'
      for (const terceira of [0, 1, 2]) {
        const nova = atual.map((n, k) => (k === terceira ? n + 2 : n - 1))
        if (nova.every((n) => n >= 0)) fila.push(nova)
      }
    }
    return 'Não'
  },
  // 11.
  () => 2 ** 20 % 7,
  // 12.
  () => ate(100, 1).filter((n) => n % 4 === 2 && n % 5 === 2).length,
  // 13.
  () => primeiro(ate(1000, 1), (t) => t / 4 + 90 === (5 * t) / 8),
  // 14. Um tanque de 12 litros, hora a hora.
  () => primeiro(ate(12, 1), (h) => h * 3 + h === 12),
  // 15.
  () => {
    const menor = primeiro(ate(20), (n) => n * n < 74 && (n + 1) ** 2 > 74)
    return `entre ${menor} e ${menor + 1}`
  },
  // 16.
  () => Math.max(...ate(50, -50).filter((x) => x * x - 9 * x + 20 === 0)),
  // 17. O trabalho de cada pessoa em cada dia.
  () => primeiro(ate(100, 1), (dias) => dias * 6 * 120 === 360 * 4 * 3),
  // 18. Em centavos, com um preço de R$ 100.
  () => (10000 + 1000 + (11000 * 3) / 10) / 100 - 100,
  // 19. A área pelos cantos do quadrado.
  () => {
    const cantos = [
      [0, 1],
      [2, 4],
      [5, 2],
      [3, -1],
    ] as const
    const dobro = cantos.reduce((total, [x, y], k) => {
      const [X, Y] = cantos[(k + 1) % 4] ?? [0, 0]
      return total + x * Y - X * y
    }, 0)
    return Math.abs(dobro) / 2
  },
  // 20. A altura da reta que sai da ponta da sombra e passa pela cabeça da pessoa.
  () => (1.5 * (6 + 3)) / 3,
  // 21. A distância do canto reto até a reta da hipotenusa.
  () => Math.round((Math.abs(9 * 0 + 12 * 0 - 9 * 12) / Math.hypot(9, 12)) * 1000) / 1000,
  // 22.
  () => primeiro(ate(100, 1), (bc) => bc * 4 === 8 * (4 + 2)),
  // 23.
  () => primeiro(ate(100, 1), (lado) => lado * lado * 18 === 6 * 6 * 50),
  // 24. O raio a cada quarto da altura: 8, 6, 4, 2 e 0.
  () => [8, 6, 4, 2, 0].map((raio) => raio * raio)[1] ?? 0,
  // 25. Todas as construções que têm essas duas vistas.
  () =>
    Math.max(
      ...ate(255)
        .map((n) => [n % 4, (n >> 2) % 4, (n >> 4) % 4, (n >> 6) % 4] as const)
        .filter(
          ([a, b, c, d]) =>
            Math.max(a, c) === 3 &&
            Math.max(b, d) === 1 &&
            Math.max(a, b) === 3 &&
            Math.max(c, d) === 2,
        )
        .map(([a, b, c, d]) => a + b + c + d),
    ),
]
