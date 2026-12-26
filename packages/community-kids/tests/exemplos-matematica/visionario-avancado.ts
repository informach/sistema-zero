/** A segunda conta dos 25 exemplos do Visionário · Avançado: contar, buscar ou montar, na ordem do mapa. */
const ate = (n: number, inicio = 1) => Array.from({ length: n - inicio + 1 }, (_, k) => k + inicio)
const acha = (serve: (n: number) => boolean) => ate(9999, 0).find(serve) ?? Number.NaN
const soma = (lista: number[]) => lista.reduce((a, b) => a + b, 0)
/** Todos os grupos de `k` nomes tirados da lista. */
const grupos = <T>(nomes: T[], k: number): T[][] =>
  k === 0
    ? [[]]
    : nomes.flatMap((x, i) => grupos(nomes.slice(i + 1), k - 1).map((resto) => [x, ...resto]))
const ordens = (letras: string[]): string[] =>
  letras.length === 0
    ? ['']
    : letras.flatMap((x, i) => ordens(letras.filter((_, j) => j !== i)).map((resto) => x + resto))
/** Os movimentos da torre de Hanói, um por um. */
const hanoi = (n: number, de = 'A', para = 'C', meio = 'B'): string[] =>
  n === 0 ? [] : [...hanoi(n - 1, de, meio, para), de + para, ...hanoi(n - 1, meio, para, de)]
/** O sapo pula sem sair de −300 a 300. Ele pisa no alvo? */
function sapo(pulos: number[], alvo: number) {
  const visto = new Set([0])
  for (const lugar of visto)
    for (const p of pulos) if (Math.abs(lugar + p) <= 300) visto.add(lugar + p)
  return visto.has(alvo) ? 'sim' : 'não'
}

export const contas: (() => number | string)[] = [
  () => 0b1101,
  () => [...new Set(ate(3000).flatMap((n) => (n % 15 === 9 ? [n % 5] : [])))].join(' '),
  () => sapo([6, -9], 10),
  () => String(6 * (1 - 3 / 6) ** 2).replace('.', ','),
  () => {
    const x = acha((n) => n * (10 - n) === 21)
    return x ** 2 + (10 - x) ** 2
  },
  () => acha((k) => 16 - 4 * k === 0),
  () => ate(50, -50).filter((x) => x * x < 10).length,
  () =>
    ate(99, -99)
      .filter((x) => x * x === 7 * x)
      .join(' e '),
  () => acha((x) => 3 * x - 4 === 11),
  () => acha((h) => 40 + 2 * h === 7 * h),
  () => ['círculo', 'quadrado', 'triângulo', 'estrela'][(31 - 1) % 4] ?? '',
  () => soma(ate(4).map((n) => n ** 3)),
  () => ate(99).find((n) => 2 ** n > 10 * n) ?? Number.NaN,
  () => hanoi(5).length,
  () =>
    Math.max(
      ...ate(99).filter((v) => !ate(30, 0).some((a) => v - 7 * a >= 0 && (v - 7 * a) % 4 === 0)),
    ),
  () => new Set(ordens([...'CASA'])).size,
  () => grupos([...'abcdPQR'], 3).filter((g) => /[PQR]/.test(g.join(''))).length,
  () =>
    ate(12).find((k) => grupos(ate(12), k).every((g) => g.some((x) => g.includes(13 - x)))) ?? 0,
  () => 40 - (20 + 18 + 14 - 8 - 6 - 5 + 3),
  () => ate(100).flatMap((a) => ate(100).filter((b) => a > 70 && b > 70)).length / 100,
  () => [4, 6, 8].filter((d) => !ate(99).some((n) => (n * n) % 10 === d)).join(' '),
  () => 'algum gato não é preto',
  () => acha((x) => 2 * x === 180 - (180 - 130)),
  () => (4 * 5 * 4 * 2) / 2,
  () =>
    ate(3).flatMap((x) => ate(3).flatMap((y) => ate(4).filter(() => x !== 2 || y !== 2))).length,
]
