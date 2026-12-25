/** A segunda conta dos 25 exemplos do Inventor · Intermediário: contar, buscar ou montar, na ordem do mapa. */
const ate = (n: number) => Array.from({ length: n }, (_, k) => k + 1)

/** Todas as ordens de uma palavra, sem repetir. */
const ordens = (letras: string): string[] =>
  letras.length < 2
    ? [letras]
    : [
        ...new Set(
          [...letras].flatMap((letra, k) =>
            ordens(letras.slice(0, k) + letras.slice(k + 1)).map((resto) => letra + resto),
          ),
        ),
      ]

export const contas: (() => number | string)[] = [
  () => ate(3).flatMap((s) => ate(6).filter((m) => `${s}${m}` !== '11')).length,
  () => ate(4).flatMap((a) => ate(4).filter((b) => b > a)).length,
  () => ordens('DDDDC').length,
  // A menor quantidade em que nem a divisão mais espalhada escapa de quatro.
  () =>
    ate(60).find((pecas) => {
      const caixas = [0, 0, 0]
      for (let k = 0; k < pecas; k++) caixas[k % 3] = (caixas[k % 3] ?? 0) + 1
      return Math.max(...caixas) >= 4
    }) ?? 0,
  () => {
    const comRodas = ['bicicleta', 'skate', 'patins']
    return comRodas.every((brinquedo) => brinquedo === 'bicicleta') ? 'Sim' : 'Não'
  },
  () => ate(16).filter((k) => k % 2 === 0).length - ate(15).filter((k) => k % 3 === 0).length,
  () => {
    const pecas = ate(18).filter((k) => k % 2 === 0)
    return pecas.filter((_, k) => k % 3 !== 0).length
  },
  // Quatro pedaços de 30 metros.
  () => ate(4).reduce((metros) => metros + 3000 / 100, 0),
  () => ate(100).find((preco) => preco - preco / 5 === 36) ?? 0,
  () => {
    const depois = 300 + 300 * 0.1
    return Math.round(depois - depois * 0.2)
  },
  () => ate(22).map((k) => ['Quadrado', 'Estrela', 'Círculo'][k % 3])[21] ?? '',
  () => ate(25).find((x) => x + x + 7 === 25) ?? 0,
  () => {
    const restos = new Set(ate(200).flatMap((n) => (n % 6 === 4 ? [(n + 5) % 6] : [])))
    return restos.size === 1 ? ([...restos][0] ?? -1) : -1
  },
  () => ate(100).find((s) => s % 6 === 0 && s % 8 === 0) ?? 0,
  () => ate(13).filter((lugar) => lugar > 2 && lugar < 13 - 3 + 1).length,
  // Um retângulo de 6 por 3, lado a lado.
  () => {
    const casas = new Set(ate(6).flatMap((x) => ate(3).map((y) => `${x},${y}`)))
    return [...casas].reduce((volta, casa) => {
      const [x = 0, y = 0] = casa.split(',').map(Number)
      const vizinhas = [`${x + 1},${y}`, `${x - 1},${y}`, `${x},${y + 1}`, `${x},${y - 1}`]
      return volta + vizinhas.filter((v) => !casas.has(v)).length
    }, 0)
  },
  () => ate(9).flatMap((x) => ate(6).filter((y) => !(x > 5 && y > 4))).length,
  () =>
    ate(21)
      .map((k) => k - 11)
      .find((x) => (x + 5) / 2 === 2) ?? 0,
  // Um polígono regular: cada canto de fora vira 360 ÷ 10.
  () => ate(10).reduce((soma) => soma + (180 - 360 / 10), 0),
  () => Math.hypot(9, 12),
  () => {
    const fichas = ['a', 'a', 'a', 'm', 'm', 'm', 'm']
    const tiradas = fichas.flatMap((x, i) => fichas.flatMap((y, j) => (i === j ? [] : [x + y])))
    return `1/${tiradas.length / tiradas.filter((t) => t === 'aa').length}`
  },
  () => ate(12).find((pontos) => pontos + pontos + pontos === 1 + 6 + 5) ?? 0,
  () => ate(3002).find((x) => x + 1458 === 3002) ?? 0,
  // Fatias muito finas da pirâmide, da ponta até a base.
  () => {
    const fatias = 100000
    let volume = 0
    for (let k = 0; k < fatias; k++) volume += 30 * ((k + 0.5) / fatias) ** 2 * (5 / fatias)
    return Math.round(volume)
  },
  () =>
    ate(3)
      .flatMap(() => ate(2).flatMap(() => ate(3)))
      .slice(5 + 7).length,
]
