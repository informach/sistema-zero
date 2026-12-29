/** A segunda conta de cada resposta do “Ver exemplo” do Construtor · Básico, na ordem do mapa. */
const ate = (n: number) => Array.from({ length: n }, (_, k) => k)
const reais = (centavos: number) =>
  `R$ ${Math.floor(centavos / 100)},${String(centavos % 100).padStart(2, '0')}`
const comPonto = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '.')
/** Todas as ordens das cartas. */
const ordens = (cartas: number[]): number[][] =>
  cartas.length < 2
    ? [cartas]
    : cartas.flatMap((c) => ordens(cartas.filter((o) => o !== c)).map((resto) => [c, ...resto]))

export const contas: (() => number | string)[] = [
  () => [...Array(5).fill(3), ...Array(4).fill(2)].reduce((t: number, r: number) => t + r, 0),
  () => `${ate(121).filter((m) => m >= 35 && m < 75).length} minutos`,
  () => {
    let n = 6
    for (const _ of ate(7)) n += 5
    return n
  },
  () => ate(100).find((fita) => (fita / 5) * 2 === 14) ?? 0,
  () => ate(24).find((caixa) => 4 * caixa + 3 === 23) ?? 0,
  () => ate(4 * 3 * 2).filter((lugar) => lugar >= 15).length,
  () => ['para cima', 'para a direita', 'para baixo', 'para a esquerda'][6 % 4] ?? '',
  () => ate(29).find((lado) => lado + lado + lado + lado === 28) ?? 0,
  () => ate(4).flatMap((s) => ate(3).filter((m) => s + m > 0)).length,
  () => 'BCDE'.length - 1 + (3 - 1),
  () => 25 - [8, 9, 3].reduce((t, v) => t + v, 0),
  () => ate(15).filter((lugar) => lugar > 5 && lugar < 15 - 3).length,
  () => ate(61).find((parte) => parte * 100 === 75 * 60) ?? 0,
  () => {
    let [claras, escuras] = [0, 0]
    while (escuras < 8) [claras, escuras] = [claras + 5, escuras + 2]
    return claras
  },
  () => ate(12).find((cheia) => 3 * cheia >= 11) ?? 0,
  () => {
    const bola = ate(9)
    const nada = ate(6).map((n) => n + 5)
    return ate(16).filter((c) => !bola.includes(c) && !nada.includes(c)).length
  },
  () => comPonto(3 * 1000 + 14 * 100 + 6),
  () => ate(28).find((pequena) => pequena + 2 * pequena === 27) ?? 0,
  () => reais(700 - 425),
  () => ate(29).reduce((t) => t + 26, 0),
  () => ate(59).find((vans) => vans * 9 >= 58) ?? 0,
  () => 11.5 - 4,
  () =>
    ['segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'][
      26 % 7
    ] ?? 'domingo',
  () =>
    comPonto(
      Math.max(
        ...ordens([0, 2, 6, 7])
          .filter(([primeira]) => primeira)
          .map((cartas) => Number(cartas.join('')))
          .filter((n) => n % 2),
      ),
    ),
  () => ate(7).flatMap((a) => ate(7).filter((b) => b - a > 1 && !(a === 0 && b === 6))).length,
]
