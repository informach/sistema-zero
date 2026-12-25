/** A segunda conta dos 25 exemplos do Inventor · Básico: contar, buscar ou montar, na ordem do mapa. */
const ate = (n: number) => Array.from({ length: n }, (_, k) => k + 1)

export const contas: (() => number | string)[] = [
  () => ate(42).find((parte) => parte + parte + parte + parte + parte + parte === 42) ?? 0,
  // De cada 5 livros do carrinho, 3 são de aventura.
  () => ate(40).filter((livro) => livro % 5 < 3).length,
  () => 25 / 100,
  () => {
    let [claras, escuras] = [3, 5]
    while (claras < 9) [claras, escuras] = [claras + 3, escuras + 5]
    return escuras
  },
  () => new Set(ate(3).flatMap((s) => ate(5).map((m) => `${s}-${m}`))).size,
  () => 2378 - -1265,
  () => ate(952).filter((grupos) => grupos * 6 <= 952).length,
  () => {
    let sobra = 26
    while (sobra >= 7) sobra -= 7
    return sobra
  },
  () => Math.max(...ate(20).filter((d) => 20 % d === 0 && 28 % d === 0)),
  () =>
    new Date(Date.UTC(2024, 0, 1 + 16)).toLocaleDateString('pt-BR', {
      weekday: 'long',
      timeZone: 'UTC',
    }),
  () => {
    let numero = 4
    for (let posicao = 1; posicao < 6; posicao++) numero += 5
    return numero
  },
  () => ate(26).find((x) => x + x + x + 8 === 26) ?? 0,
  () => ate(27).find((x) => 12 + 5 + x === 27) ?? 0,
  () => ate(13).indexOf(6),
  () => ate(4).reduce((x) => x + 1, 3),
  // Três passos para o lado e um para cima.
  () => [5, 5, 5, 5].reduce((total, passo) => total + passo),
  () => [3, 7, 3, 7].reduce((total, lado) => total + lado),
  () => ate(180).find((graus) => 50 + 72 + graus === 180) ?? 0,
  () => ate(3).flatMap(() => ate(3)).length,
  () => {
    const [x, y, espelho] = [4, 2, 0]
    return `(−${Math.abs(espelho - (x - espelho))}, ${y})`
  },
  () => {
    const boas = ate(6).filter((face) => face > 4).length
    return `1/${6 / boas}`
  },
  () => `${'VVVAAAAA'.split('V').length - 1}/${'VVVAAAAA'.length}`,
  // As somas que o quadro mostra, na ordem em que aparecem.
  () => {
    const somas = [
      2, 10, 7, 12, 7, 8, 10, 8, 7, 10, 9, 8, 6, 6, 8, 3, 8, 11, 6, 9, 7, 9, 6, 8, 7, 4, 7, 5, 10,
      6,
    ]
    return `1/${somas.length / somas.filter((soma) => soma === 6).length}`
  },
  () => ate(4).flatMap(() => ate(3).flatMap(() => ate(3))).length,
  () => ate(4 + 5 + 3).filter((casa) => casa % 2 === 0).length,
]
