/** A segunda conta dos 25 exemplos do Inventor · Básico: contar, buscar ou montar, na ordem do mapa. */
const ate = (n: number) => Array.from({ length: n }, (_, k) => k + 1)

export const contas: (() => number | string)[] = [
  // Tira 1 de cada 4 centímetros.
  () => ate(28).filter((cm) => cm % 4 !== 0).length,
  () => ate(40).filter((livro) => livro % 5 < 3).length,
  () => 25 / 100,
  () => {
    let [claras, escuras] = [3, 5]
    while (claras < 9) [claras, escuras] = [claras + 3, escuras + 5]
    return escuras
  },
  () =>
    ['coco', 'milho', 'cacau']
      .flatMap((massa) => ['uva', 'mel', 'limão'].map((calda) => `${massa} com ${calda}`))
      .filter((doce) => doce !== 'coco com uva').length,
  () => ((1465 - -2178) / 100).toFixed(2).replace('.', ','),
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
  () => {
    const pessoas = ['Debinha', 'Dedé', 'Júlio']
    const ordens = [
      ['flauta', 'tambor', 'violão'],
      ['flauta', 'violão', 'tambor'],
      ['tambor', 'flauta', 'violão'],
      ['tambor', 'violão', 'flauta'],
      ['violão', 'flauta', 'tambor'],
      ['violão', 'tambor', 'flauta'],
    ]
    const certas = ordens.filter(([debinha, dede]) => dede === 'violão' && debinha !== 'flauta')
    return certas.length === 1 ? (pessoas[certas[0]?.indexOf('flauta') ?? -1] ?? '') : ''
  },
  () => ate(4).reduce((x) => x + 1, 3),
  // Três passos para o lado e um para cima.
  () => {
    // Cada caminho é uma sequência de 4 passos com um só para a direita.
    const todos = ate(4).reduce((lista) => lista.flatMap((c) => [`${c}D`, `${c}C`]), [''])
    return todos.filter((c) => c.split('D').length === 2).length
  },
  () => [3, 7, 3, 7].reduce((total, lado) => total + lado),
  () => ate(180).find((graus) => 50 + 72 + graus === 180) ?? 0,
  () => {
    // A dobra que sai de uma ponta só encaixa se as outras duas estão à mesma distância dela.
    const pontas = [
      [-1.8, 0],
      [1.8, 0],
      [0, 6],
    ] as const
    return pontas.filter(([x, y]) => {
      const longe = pontas
        .map(([a, b]) => Math.hypot(a - x, b - y))
        .filter((distancia) => distancia > 0)
      return longe[0] === longe[1]
    }).length
  },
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
    // Passa um lápis da caixa mais cheia para a mais vazia até igualar.
    const caixas = [2, 6, 4]
    while (Math.max(...caixas) > Math.min(...caixas)) {
      caixas[caixas.indexOf(Math.max(...caixas))]!--
      caixas[caixas.indexOf(Math.min(...caixas))]!++
    }
    return caixas[0] ?? 0
  },
  () => ate(4).flatMap(() => ate(3).flatMap(() => ate(3))).length,
  () => {
    // Numa fileira de quatro faces que dá a volta no cubo, a de frente está duas casas adiante.
    const volta = [1, 3, 4, 6]
    return volta[(volta.indexOf(1) + 2) % volta.length] ?? 0
  },
]
