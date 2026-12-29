/** A segunda conta dos 25 exemplos do Visionário · Básico: contar, buscar ou montar, na ordem do mapa. */
const ate = (n: number, inicio = 1) => Array.from({ length: n - inicio + 1 }, (_, k) => k + inicio)
const acha = (serve: (n: number) => boolean) => ate(9999, 0).find(serve) ?? Number.NaN
const soma = (lista: number[]) => lista.reduce((a, b) => a + b, 0)
const dados = ate(6).flatMap((a) => ate(6).map((b) => [a, b]))

export const contas: (() => number | string)[] = [
  () =>
    [...'ABCDE'].flatMap((a) =>
      [...'ABCDE'].flatMap((b) => [...'ABCDE'].filter((c) => new Set([a, b, c]).size === 3)),
    ).length,
  () => acha((x) => 4 * x + 3 === 2 * x + 15),
  () => acha((preco) => preco * 100 - preco * 30 === 210 * 100 && preco > 0),
  () => ate(50).filter((n) => n % 4 === 2).length,
  // Em doze avos do tanque, para não usar fração.
  () => acha((horas) => horas * (12 / 4 + 12 / 12) === 12),
  () => ate(5).flatMap((a) => ate(5).filter((b) => a < b)).length,
  () => Math.round(5 * Math.sin(Math.PI / 2) + 2 * Math.cos(Math.PI / 2)),
  () => acha((livros) => Math.ceil(livros / 4) >= 4),
  () => {
    const pares = dados.filter(([a = 0, b = 0]) => a + b === 9)
    return pares.filter((p) => p.includes(5)).length * 2 === pares.length ? '1/2' : 'outra'
  },
  () => {
    const onibus = [
      { cor: 'azul', linha: true },
      { cor: 'azul', linha: false },
      { cor: 'vermelho', linha: false },
    ]
    return onibus.some((o) => o.cor === 'vermelho' && o.linha) ? 'sim' : 'não'
  },
  () => ((x) => x + x + x + 2)(2 ** 2),
  () => ate(20).find((x) => 2 * x + 3 * (x - 2) === 19) ?? 0,
  () => acha((x) => x ** 3 === 27 ** 2),
  () => acha((k) => 3 ** 2 - 5 * 3 + k === 0),
  () => acha((horas) => horas * 3 === 5 * 6),
  () => {
    for (const a of ate(50))
      for (const r of ate(50)) if (a + 2 * r === 14 && a + 7 * r === 39) return a
    return 0
  },
  () => ate(200, 50).filter((n) => n % 6 === 0).length,
  () => soma(ate(29, 11).filter((n) => n % 2 === 1)),
  () => acha((x) => 3 * x + 20 + x === 180),
  () => ate(12).flatMap(() => ate(12)).length - ate(10).flatMap(() => ate(10)).length,
  () => 2 * acha((r) => r * r === 25),
  () => acha((x) => x * x + 6 * 6 === 10 * 10),
  () => Math.round(Math.hypot(15 - 7 * Math.cos(Math.PI / 3), 7 * Math.sin(Math.PI / 3))),
  () => {
    const faces = (n: number) => (n === 1 || n === 5 ? 1 : 0)
    return ate(5).flatMap((x) =>
      ate(5).flatMap((y) => ate(5).filter((z) => faces(x) + faces(y) + faces(z) === 2)),
    ).length
  },
  () => new Set(['a', 'a', 'b', 'b', 'b', 'c']).size,
]
