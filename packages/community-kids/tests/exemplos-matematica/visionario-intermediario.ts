/** A segunda conta dos 35 exemplos do Visionário · Intermediário: contar, buscar ou montar, na ordem do mapa. */
const ate = (n: number, inicio = 1) => Array.from({ length: n - inicio + 1 }, (_, k) => k + inicio)
const acha = (serve: (n: number) => boolean) => ate(9999, 0).find(serve) ?? Number.NaN
const soma = (lista: number[]) => lista.reduce((a, b) => a + b, 0)
const perto = (a: number, b: number) => Math.abs(a - b) < 1e-9
/** Os casos que servem sobre todos, em fração simplificada. */
function chance(todos: unknown[], servem: unknown[]) {
  const d = Math.max(
    ...ate(servem.length).filter((n) => servem.length % n === 0 && todos.length % n === 0),
  )
  return `${servem.length / d}/${todos.length / d}`
}
/** Todas as listas de `casas` itens tirados de `opcoes`. */
const listas = <T>(opcoes: T[], casas: number): T[][] =>
  casas === 0 ? [[]] : listas(opcoes, casas - 1).flatMap((l) => opcoes.map((o) => [...l, o]))
const lado = (b: number, c: number, graus: number) =>
  Math.hypot(b - c * Math.cos((graus * Math.PI) / 180), c * Math.sin((graus * Math.PI) / 180))

export const contas: (() => number | string)[] = [
  () => String(2 * 10 ** 6 * 8 * 10 ** 3).length - 1,
  () => 3 ** 7 % 5,
  () => acha((t) => t > 0 && [6, 8, 9].every((d) => t % d === 0)),
  () => acha((x) => 4 * 50 + 20 * x === 30 * (4 + x)),
  () => {
    let saldo = 2000
    for (const _ of ate(2)) saldo += saldo / 10
    return Math.round(saldo - (2000 + 2 * 200))
  },
  () => ate(5).flatMap((n) => listas([1, 2], n).filter((l) => soma(l) === 5)).length,
  () => acha((k) => k * k * 2 === 72),
  () => acha((carros) => 4 * carros + 2 * (15 - carros) === 44),
  () => 10 + soma(ate(5, 2).map(() => 4)),
  () => acha((h) => 22 - 3 * h === 14 - h),
  () => Math.max(...ate(400, 0).map((t) => 8 * (t / 100) - 2 * (t / 100) ** 2)),
  () => ((x) => x * x * x - 2 * x + 5)(3),
  () => soma(ate(17).map(() => 23)),
  () => acha((x) => x + 1 === 9 - x),
  () => ([{ aberta: true, acesa: false }].every((c) => c.aberta || c.acesa) ? 'sim' : 'não'),
  () => acha((n) => n > 0 && n % 3 === 0 && n % 2 === 0),
  () => acha((n) => Math.ceil(n / 5) >= 3),
  () => listas([...'ABC'], 4).filter((l) => l.every((x, i) => x !== l[i + 1])).length,
  () => listas([0, 1], 6).filter((l) => soma(l) === 3 && soma(l.slice(0, 3)) === 1).length,
  () => ate(60).filter((n) => n % 3 !== 0 && n % 4 !== 0).length,
  () => soma([7, 7, 7, 9, 9]) / 5,
  () => {
    const pares = listas(ate(6), 2)
    return chance(
      pares,
      pares.filter((p) => soma(p) === 5),
    )
  },
  () => {
    const pares = listas(ate(12), 2).filter(([a, b]) => a !== b)
    return chance(
      pares,
      pares.filter(([a = 0, b = 0]) => a <= 6 !== b <= 6),
    )
  },
  () => Math.hypot(8 + 1, 14 - 2),
  () => acha((x) => x * 5 === 4 * 10),
  () => ate(30).flatMap((x) => ate(22).filter((y) => x <= 3 || x > 27 || y <= 3 || y > 19)).length,
  () => ((10 - 2) * 180) / 10,
  () => acha((k) => k + 3 ** 2 === 5 ** 2),
  () => Math.round(600 * Math.sin(Math.PI / 6)),
  () => acha((x) => perto(x, lado(8, 15, 60))),
  () => acha((x) => perto(x, (12 * 7 * Math.sin(Math.PI / 6)) / 2)),
  () => 6 * 6 + 2 * 6 * 4 + 2 * 6 * 4,
  () => soma(ate(8).map(() => (5 * 12) / 2)),
  () => acha((d) => d * d === 2 ** 2 + 3 ** 2 + 6 ** 2),
  () => {
    const cubos = new Set(
      ate(2).flatMap((x) => ate(3).flatMap((y) => ate(4).map((z) => [x, y, z].join()))),
    )
    return soma(
      [...cubos].map((c) => {
        const p = c.split(',').map(Number)
        return ate(3)
          .flatMap((e) => [1, -1].map((d) => p.map((v, i) => (i === e - 1 ? v + d : v)).join()))
          .filter((v) => !cubos.has(v)).length
      }),
    )
  },
]
