/** A segunda conta dos 25 exemplos do Inventor · Avançado: contar, buscar ou montar, na ordem do mapa. */
const ate = (n: number) => Array.from({ length: n }, (_, k) => k + 1)
const somar = (lista: number[]) => lista.reduce((total, n) => total + n, 0)

export const contas: (() => number | string)[] = [
  () => {
    let escolhas = ['']
    for (const adesivo of 'ABC') escolhas = [...escolhas, ...escolhas.map((e) => e + adesivo)]
    return new Set(escolhas).size
  },
  () =>
    new Set([...'ABCDE'].flatMap((a) => [...'ABCDE'].filter((b) => b > a).map((b) => a + b))).size,
  // Anda na malha de verdade e só conta quem pisou no alvo.
  () => {
    const andar = (x: number, y: number, pisou: boolean): number => {
      const alvo = pisou || (x === 2 && y === 1)
      if (x === 3 && y === 3) return alvo ? 1 : 0
      return (x < 3 ? andar(x + 1, y, alvo) : 0) + (y < 3 ? andar(x, y + 1, alvo) : 0)
    }
    return andar(0, 0, false)
  },
  // O maior grupo de cartões sem nenhuma soma 7, mais um.
  () => {
    let maior = 0
    for (let grupo = 0; grupo < 64; grupo++) {
      const cartoes = ate(6).filter((c) => grupo & (1 << (c - 1)))
      if (!cartoes.some((a) => cartoes.some((b) => a !== b && a + b === 7)))
        maior = Math.max(maior, cartoes.length)
    }
    return maior + 1
  },
  () => {
    const saidas = ate(7).map(() => 0)
    let fichas = 0
    while (Math.max(...saidas) < 3) {
      const rara = saidas.indexOf(Math.min(...saidas))
      saidas[rara] = (saidas[rara] ?? 0) + 1
      fichas++
    }
    return fichas
  },
  () => ate(40).find((n) => n > 7 && n % 2 === 0 && n % 4 !== 0) ?? 0,
  // Em todo jeito de acender em que a frase é falsa há ao menos uma apagada, e só nesses.
  () => {
    const jeitos = ate(16).map((k) => ate(4).map((l) => Boolean((k - 1) & (1 << (l - 1)))))
    const certo = jeitos.every(
      (salas) => !salas.every((acesa) => acesa) === salas.some((acesa) => !acesa),
    )
    return certo ? 'pelo menos uma lâmpada está apagada' : ''
  },
  () => ate(20).find((soma) => (59 + soma) % 7 === 0) ?? 0,
  () => Number(String(ate(15).reduce((potencia) => potencia * 2, 1)).at(-1)),
  () => {
    const regra = (n: number) => 5 + (n - 1) * 3
    let valor = 5
    for (const posicao of ate(50)) {
      if (regra(posicao) !== valor) return ''
      valor += 3
    }
    return '5 + (n − 1) × 3'
  },
  // Dois inteiros são 6 terços.
  () => {
    let [tercos, pedacos] = [2 * 3, 0]
    while (tercos > 0) [tercos, pedacos] = [tercos - 1, pedacos + 1]
    return pedacos
  },
  () => Math.round(200 * 1.1 * 0.9),
  () => Math.max(...ate(40).filter((corte) => 40 % corte === 0 && 56 % corte === 0)),
  () => ate(225).find((lado) => lado * lado === 81 + 144) ?? 0,
  () => (Date.UTC(2023, 5, 4) - Date.UTC(2023, 4, 29)) / 86400000 + 1,
  () => Math.min(...ate(20).flatMap((l) => (20 % l ? [] : [2 * (l + 20 / l)]))),
  // Fatias finas do triângulo, da ponta até a base.
  () => {
    const fatias = 100000
    return Math.round(somar(ate(fatias).map((k) => (10 * (k - 0.5)) / fatias)) * (7 / fatias))
  },
  () => {
    const [x, y] = [-1, 3]
    const giro = Math.PI / 2
    return Math.round(x * Math.cos(giro) - y * Math.sin(giro)) + 5
  },
  () => ate(180).find((fora) => 40 + 75 + (180 - fora) === 180) ?? 0,
  // Todas as montagens de 0 a 2 cubos em cada casa.
  () => {
    let menor = 9
    for (let k = 0; k < 81; k++) {
      const [a = 0, b = 0, c = 0, d = 0] = [1, 3, 9, 27].map((p) => Math.floor(k / p) % 3)
      const frente = [Math.max(a, c), Math.max(b, d)].join()
      const lado = [Math.max(a, b), Math.max(c, d)].join()
      if (frente === '2,1' && lado === '1,2') menor = Math.min(menor, a + b + c + d)
    }
    return menor
  },
  () => {
    const fichas = ['v', 'v', 'a', 'a']
    const tiradas = fichas.flatMap((x, i) => fichas.flatMap((y, j) => (i === j ? [] : [x !== y])))
    const [boas, todas] = [tiradas.filter(Boolean).length, tiradas.length]
    const divisor = Math.max(...ate(boas).filter((d) => boas % d === 0 && todas % d === 0))
    return `${boas / divisor}/${todas / divisor}`
  },
  () => ate(6).flatMap((a) => ate(6).filter((b) => a + b === 9)).length,
  () => somar([2, 5, 8, 45]) / 4 - somar([2, 5, 8]) / 3,
  // As primeiras 14 pessoas jogam futebol; o vôlei começa na décima.
  () => ate(25).filter((p) => !(p <= 14) && !(p >= 10 && p < 10 + 12)).length,
  () =>
    ate(4)
      .flatMap(() => ate(2).flatMap(() => ate(2)))
      .slice(6 + 3 + 3).length,
]
