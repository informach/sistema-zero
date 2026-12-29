/** A segunda conta de cada resposta do “Ver exemplo” do Construtor · Intermediário, na ordem do mapa. */
const ate = (n: number) => Array.from({ length: n }, (_, k) => k)
const acha = (n: number, serve: (k: number) => boolean) => ate(n).find(serve) ?? -1
/** Todas as ordens das cartas. */
const ordens = (cartas: number[]): number[][] =>
  cartas.length < 2
    ? [cartas]
    : cartas.flatMap((c) => ordens(cartas.filter((o) => o !== c)).map((resto) => [c, ...resto]))
const hora = (minutos: number) =>
  `${Math.floor(minutos / 60)}h${String(minutos % 60).padStart(2, '0')}`

export const contas: (() => number | string)[] = [
  () => {
    const pera = 1
    const abacaxi = 4 * pera
    const melao = 2 * abacaxi
    return (melao + abacaxi) / pera
  },
  () => acha(1000, (saco) => saco > 0 && 3 * saco + 100 === saco + 500),
  () => acha(100, (n) => n * 3 - 4 === 20),
  () => ate(3).flatMap((pao) => ate(5).filter((r) => !(pao === 0 && r >= 3))).length,
  () => ate(20).filter((n) => n * 650 <= 3000).length - 1,
  () => {
    // As rotas uma por uma: [por onde passa, rua do começo, rua do fim].
    const rotas = [
      ...ate(3).flatMap((a) => ate(2).map((b) => `ponte ${a} ${b}`)),
      ...ate(1).flatMap((a) => ate(4).map((b) => `praça ${a} ${b}`)),
    ]
    return new Set(rotas).size
  },
  // Seis passos, e dois deles são para cima.
  () => ate(2 ** 6).filter((m) => ate(6).filter((k) => m & (1 << k)).length === 2).length,
  () => ate(2).flatMap(() => ate(3).flatMap(() => ate(2))).length,
  () => 350 - (600 - 400),
  () => {
    const passos = ([a, b]: number[], [c, d]: number[]) =>
      Math.abs((a ?? 0) - (c ?? 0)) + Math.abs((b ?? 0) - (d ?? 0))
    return passos([1, 1], [3, 4]) + passos([3, 4], [5, 2])
  },
  () => ate(12).filter((lugar) => lugar > 12 - 7 && lugar < 8).length,
  () => {
    let cabine = 0
    for (const _ of ate(22)) cabine = (cabine + 1) % 4
    return ['em cima', 'à direita', 'embaixo', 'à esquerda'][cabine] ?? ''
  },
  () => {
    const casas = ['0,0', '1,0', '2,0', '1,1']
    const fora = casas.flatMap((casa) => {
      const [x = 0, y = 0] = casa.split(',').map(Number)
      return [`${x + 1},${y}`, `${x - 1},${y}`, `${x},${y + 1}`, `${x},${y - 1}`].filter(
        (vizinha) => !casas.includes(vizinha),
      )
    })
    return fora.reduce((t) => t + 3, 0)
  },
  () => ate(3).flatMap(() => ate(2 * 2)).length,
  () => ate(23).reduce((t) => t + 14, 0),
  () => {
    let [posicao, n] = [1, 5]
    while (n < 47) [posicao, n] = [posicao + 1, n + 6]
    return `${posicao}ª`
  },
  () => acha(26, (meninos) => 9 + (25 - meninos) === 21),
  () => `${acha(51, (troco) => 9 + 9 + 3 + 3 + 3 + 2 + troco === 50)} reais`,
  () =>
    // O menor número de balas em que nenhuma mistura fica com um sabor só.
    acha(
      11,
      (n) => n > 1 && !ate(n + 1).some((uva) => uva <= 4 && n - uva <= 6 && !(uva && n - uva)),
    ),
  () => {
    const numeros = ordens([1, 3, 4, 7, 9]).map((c) => Number(c.join('')))
    const perto = numeros.reduce((a, b) => (Math.abs(b - 40000) < Math.abs(a - 40000) ? b : a))
    return String(perto).replace(/\B(?=(\d{3})+$)/g, '.')
  },
  () => hora(16 * 60 + 20 - 95),
  // Dia 1 é quinta (4, com domingo valendo 0).
  () => Math.max(...ate(30).flatMap((k) => ((4 + k) % 7 === 0 ? [k + 1] : []))),
  () => (5 * 4 + 3) / 4,
  () => (1750 + 2500) / 1000,
  () => acha(100, (n) => n > 0 && n - n / 3 - (n - n / 3) / 2 === 8),
]
