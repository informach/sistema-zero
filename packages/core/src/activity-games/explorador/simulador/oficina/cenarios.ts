import type { AgeBand } from '../../../../age-bands/vocabulary'

const guiadas: Record<AgeBand, number> = {
  faisca: 10,
  explorador: 0,
  construtor: 5,
  inventor: 0,
  arquiteto: 6,
  visionario: 7,
  realizador: 7,
}
export function etapaDaOficina(serie: number) {
  return serie === 0 ? 1 : serie >= 10 ? serie - 8 : serie
}
export function praticaGuiada(f: AgeBand, serie: number, round: number) {
  // A primeira parada livre da quitanda exigia somar três preços e incluir uma uva.
  // Na biblioteca, só peça essas combinações depois de trabalhar as restrições.
  if (f === 'explorador' && [0, 10, 14, 16, 17, 18].includes(serie)) return true
  return round < 3 || etapaDaOficina(serie) <= guiadas[f]
}
/** Os dias 0 a 2 são a partida livre e a primeira parada já publicada.
 * As situações 1 a 9 são as aulas, 10 a 17 são as demais paradas e 18 é o desafio. */
export const INICIO_PRATICAS = 60
export function diaDaOficina(tarefa: { round: number; scenario?: number; pratica?: true }) {
  // As duas encomendas com caixa da aula do Arquiteto ficam fora dos 18 cenários das trilhas.
  if (tarefa.scenario === undefined && tarefa.round > 3) return 3 - tarefa.round
  return (tarefa.pratica ? INICIO_PRATICAS : 0) + (tarefa.scenario ?? 0) * 3 + tarefa.round - 1
}

export function contexto(dia: number) {
  const serie = Math.floor(dia / 3)
  const biblioteca = serie >= 10
  const aula = biblioteca ? serie - 8 : serie
  const rodada = dia % 3
  return { aula, rodada, biblioteca, nivel: Math.min(2, Math.floor((aula - 1) / 3)) }
}

const cestas = [
  ['a', 'b', 'u'],
  ['aa', 'uu', 'bb'],
  ['ab', 'ua', 'bu'],
  ['aaa', 'bbb', 'uuu'],
  ['aab', 'bbu', 'uua'],
  ['abu', 'uba', 'bau'],
  ['bba', 'aau', 'uub'],
  ['uab', 'bub', 'aua'],
  ['ubu', 'bab', 'baa'],
  ['bb', 'aa', 'uu'],
  ['ua', 'bu', 'ab'],
  ['uuu', 'aaa', 'bbb'],
  ['abb', 'uaa', 'buu'],
  ['bua', 'aub', 'uab'],
  ['uua', 'aab', 'bbu'],
  ['aba', 'uau', 'bub'],
  ['ubu', 'baa', 'aub'],
  ['ba', 'uub', 'bua'],
]
export function cestaDoDia(dia: number) {
  const { rodada } = contexto(dia)
  return [...cestas[Math.floor(dia / 3) - 1]![rodada]!].map((c) =>
    c === 'a' ? 'maçã' : c === 'b' ? 'banana' : 'uva',
  )
}
/** O que o pedido da quitanda exige das frutas, além da quantidade e do valor. */
export type RegraDaCompra = '' | 'iguais' | 'variadas' | 'com' | 'sem' | 'cada'
export function compraDoDia(dia: number) {
  const { aula, rodada, biblioteca } = contexto(dia)
  const pares = ['aa', 'ab', 'bb', 'bu', 'uu', 'au']
  const trios = ['aab', 'abu', 'bbb', 'aau', 'bbu', 'buu', 'abb', 'uaa', 'auu']
  const lista = aula <= 3 ? pares : trios
  const modelo =
    aula === 1
      ? ['a', 'b', 'u'][rodada]!
      : lista[((aula - 2) * 2 + rodada + (biblioteca ? 3 : 0)) % lista.length]!
  const quantidade = modelo.length
  const limite = [...modelo].reduce((s, c) => s + (c === 'a' ? 1 : c === 'b' ? 2 : 3), 0)
  const fruta = modelo.includes('u') ? 'uva' : modelo.includes('b') ? 'banana' : 'maçã'
  const iguais = new Set(modelo).size === 1
  const regra =
    aula <= 2
      ? ''
      : aula <= 4
        ? iguais
          ? 'iguais'
          : 'variadas'
        : aula === 5 || aula === 7
          ? 'sem'
          : 'com'
  const item =
    regra === 'sem' ? ['maçã', 'banana', 'uva'].find((_, i) => !modelo.includes('abu'[i]!)) : fruta
  const detalhe =
    regra === 'com' || regra === 'sem'
      ? item
        ? ', ' + regra + ' ' + item
        : ', uma de cada tipo'
      : regra === 'iguais'
        ? ' iguais'
        : regra === 'variadas'
          ? ', de pelo menos dois tipos'
          : ''
  const ate = aula === 7 || (aula >= 9 && rodada === 0)
  const texto =
    (quantidade === 1 ? 'Uma fruta' : quantidade === 2 ? 'Duas frutas' : 'Três frutas') +
    detalhe +
    ', por ' +
    (ate ? 'até ' : 'exatamente ') +
    limite +
    (limite === 1 ? ' moeda.' : ' moedas.')
  function conferir(cesta: string[], total: number) {
    if (total > limite) return 'Faltam moedas. Troque uma fruta por outra que custe menos.'
    if (!ate && total < limite) return 'Ainda sobram moedas. O pedido precisa usar o valor exato.'
    if (regra === 'iguais' && new Set(cesta).size !== 1) return 'Escolha frutas do mesmo tipo.'
    if (regra === 'variadas' && new Set(cesta).size < 2)
      return 'Troque uma fruta para ter dois tipos diferentes.'
    if (!item && new Set(cesta).size !== 3) return 'O cliente quer uma fruta de cada tipo.'
    if (item && regra === 'com' && !cesta.includes(item))
      return 'O pedido precisa incluir ' + item + '.'
    if (item && regra === 'sem' && cesta.includes(item))
      return 'O cliente pediu uma cesta sem ' + item + '.'
    return ''
  }
  const exige: RegraDaCompra = (regra === 'com' || regra === 'sem') && !item ? 'cada' : regra
  return { quantidade, limite, texto, conferir, ate, regra: exige, item }
}

const locais = [
  'na praça',
  'no jardim',
  'no parque',
  'na quadra',
  'na escola',
  'no clube',
  'na praia',
  'na feira',
  'no festival',
  'no bairro',
]
export function barraca(dia: number) {
  const { aula, rodada, biblioteca, nivel } = contexto(dia)
  const base = 5 + ((dia * 5 + aula + Number(biblioteca)) % 11)
  const taxa = nivel === 0 ? 1 : 1 + ((aula + rodada) % 2)
  const meta = aula >= 7 && rodada === 1 && taxa === 1 ? base + 2 : base
  const clima = ['Sol', 'Chuva', 'Festa'][rodada] + ' ' + locais[aula - 1]
  const nota =
    'A R$ 3 por copo, a previsão é vender ' +
    base +
    '. Cada real a menos atrai mais duas pessoas. Preparar um copo custa R$ ' +
    taxa +
    '.'
  return { clima, base, taxa, meta, nota }
}
export function eventoDoDia(dia: number) {
  const { aula, rodada, biblioteca, nivel } = contexto(dia)
  const nome = ['Encontro', 'Mostra', 'Feira'][rodada] + ' ' + locais[aula - 1]
  const base = 40 + ((aula * 3 + rodada * 2 + Number(biblioteca)) % 6) * 10
  const taxa = nivel === 0 ? 2 : 2 + (dia % 2)
  const alvo = base + (aula >= 7 ? (rodada === 0 ? 10 : 20) : aula >= 4 ? 10 : 0)
  const publico = base + 40
  const nota =
    'O evento terá ' +
    publico +
    ' pessoas. A R$ 5, esperamos ' +
    base +
    ' aluguéis sem campanha. Divulgar custa R$ 50 e atrai mais 20 pessoas.'
  return { nome, publico, base, taxa, alvo, nota }
}
export function encomenda(dia: number) {
  const { aula, rodada, biblioteca, nivel } = contexto(dia)
  const prazo = nivel === 0 ? 2 : 3
  const n =
    [20, 30, 40][(rodada + Number(biblioteca) + aula) % 3]! *
    (prazo - (aula >= 4 && rodada === 0 ? 1 : 0))
  const material = 2 + ((dia + aula) % 4)
  const minimo = 35 + (dia % 8) * 10
  const menor = Math.min(
    ...[20, 30, 40].map((cap, i) => {
      const dias = Math.ceil(n / cap)
      return dias > prazo
        ? Infinity
        : (material + Number(dias === prazo)) * n + dias * [35, 55, 85][i]!
    }),
  )
  return { n, prazo, material, minimo, receita: menor + minimo + (nivel === 0 ? 15 : 5) }
}
const trabalhos = [
  'Cartaz',
  'Ensaio de fotos',
  'Cardápio',
  'Oficina de vídeo',
  'Site da feira',
  'Convite digital',
  'Vídeo de produto',
  'Catálogo',
  'Identidade visual',
  'Campanha',
]
export function proposta(dia: number) {
  const { aula, rodada, biblioteca, nivel } = contexto(dia)
  const nome =
    trabalhos[aula - 1] + ' ' + ['para a escola', 'para o bairro', 'para a feira'][rodada]
  const base = 600 + 100 * ((dia + aula) % 7)
  const escolha = (aula + rodada + Number(biblioteca)) % 3
  const teto = base + escolha * 100
  const maxEntrada = 25 * ((rodada + nivel + Number(biblioteca)) % 3)
  const lucro = 80 + 10 * (dia % 6)
  const caixa = 80 + 10 * (dia % 4)
  const antes = caixa + (teto * maxEntrada) / 100 - 20
  const depois = teto - antes - lucro - (nivel === 0 ? 20 : 5)
  return { nome, base, teto, maxEntrada, lucro, caixa, antes, depois }
}
