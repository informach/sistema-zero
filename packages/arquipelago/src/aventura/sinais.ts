import type { Faixa } from './faixas'
import type { Livro } from './jornada'

export type Sinais = NonNullable<Livro['sinais']>
type Sinal = NonNullable<Sinais['lugares'][number]>
type Trio = Sinal['valores']

// O mapa usa coordenadas locais. O esconderijo é relativo à ilha da cena.
export const lugares = [
  {
    nome: 'Recanto da Maré',
    icone: 'waves',
    x: 76,
    z: 150,
    alvo: [1, 2, 3],
    objeto: 'estrelas',
    visita: 6,
    segredo: [114, 139],
    inicio:
      'A maré levou as pegadas da tartaruguinha. Nico achou três rodas de estrelas na areia. Quantas vão em cada roda?',
    encontro:
      'Nico viu a tartaruguinha voltar à praia. Na carapaça, um bilhete da Íris. “A maré apagou meu mapa. Ainda bem que guardei as estrelas.”',
    pista: 'Na Praia, entre as sombrinhas e a trilha, procure a tartaruguinha.',
    bicho: 'Tartaruguinha',
    memoria:
      'Íris guardou a primeira estrela. “Ficou torta. Nico disse que parecia uma estrela dançando.”',
  },
  {
    nome: 'Colina das Pipas',
    icone: 'wind',
    x: -128,
    z: -83,
    alvo: [3, 1, 2],
    objeto: 'pás',
    visita: 11,
    segredo: [-155, -122],
    inicio:
      'O vento levou a carta da Íris. O passarinho viu onde caiu, mas precisa dos três cataventos para achar a corrente de ar.',
    encontro:
      'Os cataventos giraram e a pipa subiu. O passarinho levou a carta ao Mirante. “No meu primeiro desenho, o vento ia para o lado errado.”',
    pista: 'No Mirante, procure o passarinho à esquerda da árvore rosa.',
    bicho: 'Passarinho',
    memoria:
      'A carta tem duas setas. “Errei o rumo da pipa. Foi assim que vi o Bosque por cima das nuvens.”',
  },
  {
    nome: 'Vale das Lanternas',
    icone: 'lightbulb',
    x: -65,
    z: 51,
    alvo: [2, 3, 1],
    objeto: 'luzes',
    visita: 2,
    segredo: [-93, -39],
    inicio:
      'O sapo perdeu a trilha do lago. Os Lumis querem acender as lanternas, mas o Cinza borrou a ordem das luzes.',
    encontro:
      'O sapo viu o reflexo das lanternas e pulou até o lago. Íris escreveu na folha dele. “Eu também me perdi. Foi quando conheci os Lumis.”',
    pista: 'No Lago da Lua, procure o sapo à esquerda da chegada, perto da água.',
    bicho: 'Sapo',
    memoria:
      'O sapo guardou uma folha furada. “Queria desenhar a lua. A luz passou pelos furos e ganhei um céu inteiro.”',
  },
  {
    nome: 'Jardim dos Cogumelos',
    icone: 'sprout',
    x: 35,
    z: -142,
    alvo: [3, 2, 1],
    objeto: 'brotos',
    visita: 3,
    segredo: [-3, -132],
    inicio:
      'O coelho guardou as sementes da Íris em três vasos. Se brotarem na ordem do desenho, ele vai reconhecer o caminho da vila.',
    encontro:
      'Os cogumelos abriram e o coelho voltou à vila. Entre as raízes estava o fim da carta. “Eu mesma escondi meus rascunhos. Achei que só o desenho pronto importava.”',
    pista:
      'Na Vila Cogumelo, procure o coelhinho à direita da primeira casa lilás, perto das luzes.',
    bicho: 'Coelhinho',
    memoria:
      'O coelho trouxe o papel amassado. “Desenhei um guarda-chuva. Virei o papel e lá estava a primeira casa de cogumelo.”',
  },
] as const
export function abrirSinais(livro: Livro): Sinais {
  livro.sinais ??= { lugares: [null, null, null, null], acesos: [], lembrancas: [] }
  return livro.sinais
}
export function modelo(i: number, variacao: number): Trio {
  const alvo = lugares[i]!.alvo
  return [0, 1, 2].map((j) => alvo[(j + variacao) % 3]) as Trio
}
export function ligados(faixa: Faixa, j: number) {
  if (faixa === 'realizador' || (faixa === 'visionario' && j < 2)) return [j, (j + 1) % 3]
  return [j]
}
function mover(valores: Trio, faixa: Faixa, j: number): Trio {
  const novos: Trio = [...valores]
  for (const k of ligados(faixa, j)) novos[k] = (novos[k]! % 3) + 1
  return novos
}
export function igual(v: Trio, alvo: Trio) {
  return v.every((n, k) => n === alvo[k])
}
export function preparar(s: Sinais, i: number, faixa: Faixa, repetir = false): Sinal {
  const antigo = s.lugares[i]
  if (antigo && !repetir) return antigo
  const variacao = antigo ? (antigo.variacao + 1) % 3 : 0
  const central = (i + variacao) % 3
  const a = (central + 1) % 3,
    b = (central + 2) % 3
  const passos = {
    faisca: [central],
    explorador: [a, central],
    construtor: [central, b, a],
    inventor: [central, central, b, a],
    arquiteto: [a, a, b, central, central],
    visionario: [b, b, a, central],
    realizador: [central, central, b, a, a],
  }[faixa]
  let valores = modelo(i, variacao)
  // Dois avanços desfazem um avanço. Há sempre uma solução, inclusive nos pares.
  for (const j of passos) valores = mover(mover(valores, faixa, j), faixa, j)
  const atual = { faixa, variacao, valores }
  s.lugares[i] = atual
  return atual
}
export function ajustar(s: Sinais, i: number, j: number) {
  const atual = s.lugares[i]
  if (!atual || !Number.isInteger(j) || j < 0 || j > 2) return false
  const alvo = modelo(i, atual.variacao)
  if (igual(atual.valores, alvo)) return false
  atual.valores = mover(atual.valores, atual.faixa, j)
  if (!igual(atual.valores, alvo)) return false
  if (!s.acesos.includes(i)) s.acesos.push(i)
  return true
}
// No máximo 27 estados. A ajuda considera o rascunho atual, inclusive após um desvio.
export function proximo(atual: Sinal, i: number) {
  const alvo = modelo(i, atual.variacao)
  const fila = [{ v: atual.valores, primeiro: -1 }]
  const vistos = new Set<string>()
  for (const { v, primeiro } of fila) {
    if (igual(v, alvo)) return primeiro
    const chave = v.join('')
    if (vistos.has(chave)) continue
    vistos.add(chave)
    for (let j = 0; j < 3; j++)
      fila.push({ v: mover(v, atual.faixa, j), primeiro: primeiro < 0 ? j : primeiro })
  }
  return -1
}
