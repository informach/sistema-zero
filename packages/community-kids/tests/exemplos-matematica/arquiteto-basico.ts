/** A segunda conta de cada “Ver exemplo” do Arquiteto · Básico: contando, procurando ou montando. */
const ate = (n: number, de = 0) => [...Array(n - de + 1).keys()].map((k) => k + de)
const soma = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const primeiro = (xs: number[], serve: (x: number) => boolean) => xs.find(serve) ?? Number.NaN

export const contas: (() => number | string)[] = [
  // 1. Que casa leva o 6,2 até o 0,0062.
  () => primeiro(ate(6, -6), (n) => (6.2 * 10 ** n).toFixed(8) === '0.00620000'),
  // 2. O número que, somado a −10, volta a −6.
  () => primeiro(ate(20, -20), (x) => x + -10 === -6),
  // 3. O □ que iguala os dois lados para vários x.
  () => primeiro(ate(30), (k) => ate(9).every((x) => (x + 2) * (x + 9) === x * x + k * x + 18)),
  // 4. A primeira fração com seis casas iguais.
  () => {
    for (const b of ate(50, 2))
      for (const a of ate(b - 1, 1)) if (Math.floor((a * 1e6) / b) === 272727) return `${a}/${b}`
    return ''
  },
  // 5. O maior que divide os dois.
  () => Math.max(...ate(42, 1).filter((d) => 28 % d === 0 && 42 % d === 0)),
  // 6. Os cubos de 10 cm, um por um.
  () => ate(39).filter((x) => x % 10 === 0).length * ate(29).filter((x) => x % 10 === 0).length * 2,
  // 7. Treze vezes a décima parte.
  () => soma(Array(13).fill(60 / 10)),
  // 8. Minuto a minuto.
  () => soma(ate(12, 1).map(() => 35 / 5)),
  // 9. De 5 em 5 minutos.
  () => soma(Array(25 / 5).fill(120 / 12)),
  // 10. Os centímetros que chegam a 1.800.
  () => primeiro(ate(100), (cm) => cm * 200 === 1800),
  // 11.
  () => primeiro(ate(50, -50), (x) => 7 * x - 4 === 3 * x + 20),
  // 12.
  () => primeiro(ate(12), (c) => 4 * c + 2 * (12 - c) === 34),
  // 13. Multiplica 30 vezes e guarda só o último algarismo.
  () => ate(30, 1).reduce((fim) => (fim * 3) % 10, 1),
  // 14.
  () => primeiro(ate(20, -20), (x) => 3 * x + 10 === 4),
  // 15.
  () => soma([(-5) ** 2, -4 * -5]),
  // 16. O maior que divide as cinquenta primeiras somas.
  () =>
    Math.max(
      ...ate(12, 1).filter((d) =>
        ate(50, 1).every((k) => (2 * k + 2 * k + 2 + 2 * k + 4) % d === 0),
      ),
    ),
  // 17. O menor teto que guarda todos os lápis.
  () => primeiro(ate(31), (teto) => teto * 7 >= 31),
  // 18. Todos os códigos, um por um.
  () =>
    ate(5).flatMap((a) =>
      ate(5)
        .filter((b) => b !== a)
        .flatMap((b) => ate(5, 1).map((n) => [a, b, n])),
    ).length,
  // 19. As duplas de cantos que não são vizinhos.
  () => ate(6).flatMap((a) => ate(6).filter((b) => b > a + 1 && !(a === 0 && b === 6))).length,
  // 20. Os quadradinhos que sobram em 10.
  () => `${ate(9).filter((k) => k >= 10 / 2 + (10 * 2) / 5).length}/10`,
  // 21. O ponto da malha à mesma distância dos dois, andando a mesma coisa.
  () => {
    for (const x of ate(8))
      for (const y of ate(9)) if (x - 1 === 7 - x && 8 - y === y - 2) return `(${x}, ${y})`
    return ''
  },
  // 22.
  () => primeiro(ate(25), (h) => h * h + 7 * 7 === 25 * 25),
  // 23. Quantos giros até voltar à mesma direção.
  () => primeiro(ate(40, 1), (n) => (n * 30) % 360 === 0),
  // 24.
  () => 13 ** 2 - 5 ** 2,
  // 25. Cubinhos que não encostam em nenhuma face de fora.
  () =>
    ate(6 * 4 * 3 - 1).filter((k) => {
      const [x, y, z] = [k % 6, Math.floor(k / 6) % 4, Math.floor(k / 24)]
      return x > 0 && x < 5 && y > 0 && y < 3 && z > 0 && z < 2
    }).length,
]
