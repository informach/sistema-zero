import type { FaiscaCatalogRound } from './catalog'
import { FAISCA_FINANCAS_BASICO_STOPS } from './financas'
import type { FaiscaGameConfig, FaiscaGameSolution } from './schemas'

/**
 * Catálogo editorial da biblioteca Educação financeira · Faísca · Básico (proposta do canvas de
 * 16/12/2026): nove jogos de três rodadas, com moedinhas que valem 1 e quantidades até 8.
 * Contém as soluções: uso exclusivo do gerador de manifesto, dos testes e da prévia local.
 * Nunca importe este arquivo em código que vai para o navegador.
 */
export type FaiscaFinCatalogActivity = Readonly<{
  number: number
  slug: string
  title: string
  skill: string
  island: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8
  desafio: boolean
  home: string
  rounds: readonly [FaiscaCatalogRound, FaiscaCatalogRound, FaiscaCatalogRound]
}>

const round = (
  prompt: string,
  hint: string,
  config: FaiscaGameConfig,
  solution: FaiscaGameSolution,
): FaiscaCatalogRound => ({ prompt, hints: [hint], config, solution })

/** Título, habilidade, ilha e texto para a família vêm da trilha pública. */
const stop = (number: number, slug: string) => {
  const item = FAISCA_FINANCAS_BASICO_STOPS.find((entry) => entry.number === number)
  if (!item?.skill || !item.home) throw new Error(`Parada ausente: ${number}`)
  return {
    number,
    slug,
    title: item.title,
    skill: item.skill,
    island: item.island,
    desafio: item.desafio === true,
    home: item.home,
  }
}

const whys = (...items: [number, string][]) => items.map(([value, text]) => ({ value, text }))
const notes = (...items: [string, string][]) => items.map(([id, text]) => ({ id, text }))

export const FAISCA_FINANCAS_BASICO_ACTIVITIES: readonly FaiscaFinCatalogActivity[] = [
  {
    ...stop(1, 'troca-troca'),
    rounds: [
      round(
        'Cada moedinha vale uma fruta. Troque todas as moedinhas e conte quantas frutas levou.',
        'Passe uma moedinha de cada vez para a barraca e pegue uma fruta.',
        {
          mechanic: 'mercado',
          coins: 4,
          goal: 'contar',
          items: [
            { id: 'maca', product: 'maca', price: 1 },
            { id: 'banana', product: 'banana', price: 1 },
          ],
          ask: 'quantos',
          options: [3, 4, 5],
          theme: 'feira',
        },
        {
          mechanic: 'mercado',
          whys: whys(
            [3, 'Conte de novo as frutas na sacola: uma para cada moedinha.'],
            [5, 'Eram quatro moedinhas: não dá para levar cinco frutas.'],
          ),
          explanation: 'Quatro moedinhas, quatro frutas: uma moedinha para cada fruta.',
        },
      ),
      round(
        'Esta nota vale dois reais. Ela vale quantas moedas de um real?',
        'Cada moeda vale um real. Junte moedas até dar dois reais.',
        {
          mechanic: 'pergunta',
          cena: {
            quadros: [{ tipo: 'figuras', itens: [{ figura: 'nota-de-dois' }] }],
            setas: true,
            falta: true,
          },
          cartas: [
            {
              fala: 'Uma moeda.',
              desenho: { tipo: 'figuras', itens: [{ figura: 'moeda-de-um' }] },
            },
            {
              fala: 'Duas moedas.',
              desenho: { tipo: 'figuras', itens: [{ figura: 'moeda-de-um', quantas: 2 }] },
            },
            {
              fala: 'Três moedas.',
              desenho: { tipo: 'figuras', itens: [{ figura: 'moeda-de-um', quantas: 3 }] },
            },
          ],
        },
        {
          mechanic: 'pergunta',
          certa: 1,
          porques: [
            'Uma moeda vale só um real. A nota vale dois.',
            '',
            'Três moedas valem três reais. É mais do que a nota.',
          ],
          explanation: 'Isso! Uma nota de dois reais vale duas moedas de um real.',
        },
      ),
      round(
        'Agora a lista é maior: pão, suco e duas maçãs. Cuidado com o pirulito! Depois conte o que sobrou.',
        'Pegue uma coisa da lista de cada vez. Das seis moedinhas, quantas ficam?',
        {
          mechanic: 'mercado',
          coins: 6,
          goal: 'pedido',
          order: ['pao', 'suco', 'maca', 'maca'],
          items: [
            { id: 'pao', product: 'pao', price: 1 },
            { id: 'suco', product: 'suco', price: 1 },
            { id: 'maca', product: 'maca', price: 1 },
            { id: 'pirulito', product: 'pirulito', price: 1 },
          ],
          ask: 'sobra',
          options: [1, 2, 3],
          theme: 'lista',
        },
        {
          mechanic: 'mercado',
          whys: whys(
            [1, 'A lista tem quatro coisas, não cinco. Conte a sacola de novo.'],
            [3, 'Foram quatro coisas na sacola: pão, suco e duas maçãs.'],
          ),
          notes: notes(['pirulito', 'O pirulito não está na lista de hoje.']),
          explanation: 'Pão, suco e duas maçãs: quatro moedinhas. Das seis, sobram duas.',
        },
      ),
    ],
  },
  {
    ...stop(2, 'mercadinho-do-piquenique'),
    rounds: [
      round(
        'Escolha duas coisas diferentes. Elas juntas podem custar até cinco moedinhas.',
        'Some as bolinhas dos dois preços. Precisa dar cinco ou menos.',
        {
          mechanic: 'mercado',
          coins: 5,
          goal: 'caber',
          pick: 2,
          items: [
            { id: 'maca', product: 'maca', price: 1 },
            { id: 'suco', product: 'suco', price: 2 },
            { id: 'pao', product: 'pao', price: 2 },
            { id: 'bolo', product: 'bolo', price: 4 },
          ],
          theme: 'feira',
        },
        {
          mechanic: 'mercado',
          explanation:
            'Duas coisas que juntas custam até cinco moedinhas. O bolo só cabe com a maçã.',
        },
      ),
      round(
        'Compre um suco e uma maçã. Quantas moedinhas sobram?',
        'O suco custa duas moedinhas e a maçã uma. Pague e conte o que ficou.',
        {
          mechanic: 'mercado',
          coins: 4,
          goal: 'pedido',
          order: ['suco', 'maca'],
          items: [
            { id: 'suco', product: 'suco', price: 2 },
            { id: 'maca', product: 'maca', price: 1 },
            { id: 'pao', product: 'pao', price: 2 },
          ],
          ask: 'sobra',
          options: [0, 1, 2],
          theme: 'feira',
        },
        {
          mechanic: 'mercado',
          whys: whys(
            [0, 'O suco e a maçã custam três. Das quatro, ainda sobra uma.'],
            [2, 'Conte o preço do suco: são duas moedinhas, não uma.'],
          ),
          notes: notes(['pao', 'O pão não estava no pedido.']),
          explanation: 'Suco (dois) e maçã (um) custam três moedinhas. Das quatro, sobra uma.',
        },
      ),
      round(
        'Cuidado: a bola é cara! Com quatro moedinhas, quais duas coisas cabem?',
        'A bola custa as quatro moedinhas sozinha. Procure duas que juntas dão quatro ou menos.',
        {
          mechanic: 'mercado',
          coins: 4,
          goal: 'caber',
          pick: 2,
          items: [
            { id: 'bola', product: 'bola', price: 4 },
            { id: 'bolo', product: 'bolo', price: 3 },
            { id: 'pirulito', product: 'pirulito', price: 1 },
          ],
          theme: 'presente',
        },
        {
          mechanic: 'mercado',
          explanation: 'Só o bolo e o pirulito cabem juntos: três mais uma, quatro moedinhas.',
        },
      ),
    ],
  },
  {
    ...stop(3, 'preciso-agora'),
    rounds: [
      round(
        'Vai chover! A mochila tem lugar para três coisas. Leve o que você precisa agora.',
        'Com chuva, o que deixa você sequinho?',
        {
          mechanic: 'mochila',
          scene: 'chuva',
          slots: 3,
          items: [
            { id: 'sorvete', product: 'sorvete' },
            { id: 'capa', product: 'capa' },
            { id: 'pipa', product: 'pipa' },
            { id: 'guardachuva', product: 'guardachuva' },
            { id: 'bola', product: 'bola' },
            { id: 'bota', product: 'bota' },
          ],
        },
        {
          mechanic: 'mochila',
          needs: ['capa', 'guardachuva', 'bota'],
          notes: notes(
            ['sorvete', 'Sorvete é gostoso, mas na chuva a gente precisa ficar seco.'],
            ['pipa', 'A pipa é para dia de vento e sol, não para a chuva.'],
            ['bola', 'Dá vontade de brincar, mas a bola pode ficar para outro dia.'],
          ),
          explanation: 'Na chuva, capa, guarda-chuva e bota deixam você seco.',
        },
      ),
      round(
        'Hora do lanche! Escolha duas coisas para comer ou beber. Doce fica para outra hora.',
        'Uma coisa é para brincar ou para lanchar? Leve só o que é do lanche.',
        {
          mechanic: 'mochila',
          scene: 'lanche',
          slots: 2,
          items: [
            { id: 'pirulito', product: 'pirulito' },
            { id: 'suco', product: 'suco' },
            { id: 'carrinho', product: 'carrinho' },
            { id: 'maca', product: 'maca' },
            { id: 'pipa', product: 'pipa' },
            { id: 'pao', product: 'pao' },
          ],
        },
        {
          mechanic: 'mochila',
          needs: ['suco', 'maca', 'pao'],
          notes: notes(
            [
              'pirulito',
              'O pirulito é um doce. Doce fica para outra hora. Troque por outra coisa do lanche.',
            ],
            ['carrinho', 'O carrinho é para brincar, não para o lanche.'],
            ['pipa', 'A pipa fica para depois do lanche.'],
          ),
          explanation: 'Isso! Suco, maçã e pão são do lanche. Você levou dois deles.',
        },
      ),
      round(
        'Você tem três moedinhas. Compre duas coisas para o lanche. Doce fica para outra hora.',
        'Escolha comida que cabe nas três moedinhas.',
        {
          mechanic: 'mochila',
          scene: 'lanche',
          slots: 2,
          coins: 3,
          items: [
            { id: 'pao', product: 'pao', price: 2 },
            { id: 'maca', product: 'maca', price: 1 },
            { id: 'pirulito', product: 'pirulito', price: 1 },
            { id: 'carrinho', product: 'carrinho', price: 2 },
          ],
        },
        {
          mechanic: 'mochila',
          needs: ['pao', 'maca'],
          notes: notes(
            [
              'pirulito',
              'O pirulito é um doce. Doce fica para outra hora. Troque por outra coisa do lanche.',
            ],
            ['carrinho', 'O carrinho é para brincar: no lanche, a gente precisa comer.'],
          ),
          explanation: 'Pão e maçã: comida que cabe nas três moedinhas.',
        },
      ),
    ],
  },
  {
    ...stop(4, 'duas-barracas'),
    rounds: [
      round(
        'O suco está nas duas barracas. Compre onde sobra mais moedinha.',
        'Olhe o preço do suco na barraca do Sol e na da Lua.',
        {
          mechanic: 'mercado',
          coins: 5,
          goal: 'sobrar',
          order: ['suco'],
          items: [
            { id: 'suco-sol', product: 'suco', price: 3, stall: 'sol' },
            { id: 'suco-lua', product: 'suco', price: 2, stall: 'lua' },
          ],
        },
        {
          mechanic: 'mercado',
          explanation: 'Na barraca da Lua o suco custa duas moedinhas: sobram três.',
        },
      ),
      round(
        'A mesma bola custa vinte e um, doze ou dezenove reais. Qual é o menor preço?',
        'Olhe primeiro as barras de dez. Se empatar, olhe os soltos.',
        {
          mechanic: 'pergunta',
          cena: { quadros: [{ tipo: 'figuras', itens: [{ figura: 'bola' }] }] },
          cartas: [
            { fala: 'Vinte e um reais.', desenho: { tipo: 'numero', valor: 21 } },
            { fala: 'Doze reais.', desenho: { tipo: 'numero', valor: 12 } },
            { fala: 'Dezenove reais.', desenho: { tipo: 'numero', valor: 19 } },
          ],
        },
        {
          mechanic: 'pergunta',
          certa: 1,
          porques: [
            'Vinte e um tem duas barras de dez. Procure um preço com uma barra só.',
            '',
            'Dezenove tem uma barra e nove soltos. Outro preço tem menos soltos.',
          ],
          explanation: 'Isso! Doze é o menor preço: uma barra de dez e só dois soltos.',
        },
      ),
      round(
        'Maçã, suco e pão, gastando o mínimo. Depois conte o que sobrou.',
        'Para cada coisa, escolha a barraca mais barata.',
        {
          mechanic: 'mercado',
          coins: 5,
          goal: 'sobrar',
          order: ['maca', 'suco', 'pao'],
          items: [
            { id: 'maca-lua', product: 'maca', price: 1, stall: 'lua' },
            { id: 'suco-lua', product: 'suco', price: 2, stall: 'lua' },
            { id: 'pao-lua', product: 'pao', price: 3, stall: 'lua' },
            { id: 'maca-sol', product: 'maca', price: 2, stall: 'sol' },
            { id: 'suco-sol', product: 'suco', price: 1, stall: 'sol' },
            { id: 'pao-sol', product: 'pao', price: 2, stall: 'sol' },
          ],
          ask: 'sobra',
          options: [0, 1, 2],
        },
        {
          mechanic: 'mercado',
          whys: whys(
            [0, 'Gastando o mínimo, as três coisas custam quatro. Das cinco, sobra uma.'],
            [2, 'Some de novo: maçã um, suco um e pão dois.'],
          ),
          explanation: 'Maçã na Lua, suco e pão no Sol: quatro moedinhas. Das cinco, sobra uma.',
        },
      ),
    ],
  },
  {
    ...stop(5, 'cofrinho-da-bola'),
    rounds: [
      round(
        'A bola custa seis moedinhas. Todo dia chegam duas. Guarde até comprar a bola!',
        'Se gastar no pirulito, a bola demora mais. Guarde e conte o cofrinho.',
        {
          mechanic: 'cofrinho',
          income: [2, 2, 2],
          target: 'bola',
          items: [
            { id: 'bola', product: 'bola', price: 6 },
            { id: 'pirulito', product: 'pirulito', price: 1 },
          ],
        },
        {
          mechanic: 'cofrinho',
          explanation: 'Dois, quatro, seis: guardando três dias, dá para comprar a bola.',
        },
      ),
      round(
        'Junte três moedinhas para comprar o carrinho. Cuidado com o sorvete!',
        'Uma moedinha por dia: em quantos dias o cofrinho chega a três?',
        {
          mechanic: 'cofrinho',
          income: [1, 1, 1],
          target: 'carrinho',
          items: [
            { id: 'carrinho', product: 'carrinho', price: 3 },
            { id: 'sorvete', product: 'sorvete', price: 2 },
          ],
        },
        {
          mechanic: 'cofrinho',
          explanation: 'Um, dois, três: no terceiro dia o carrinho cabe no cofrinho.',
        },
      ),
      round(
        'Agora a bola custa sete! Chegam duas moedinhas por dia. Em quantos dias dá para comprar?',
        'Conte de dois em dois: dois, quatro, seis… E o sete?',
        {
          mechanic: 'cofrinho',
          income: [2, 2, 2, 2, 2],
          target: 'bola',
          items: [{ id: 'bola', product: 'bola', price: 7 }],
          ask: 'dias',
          options: [3, 4, 5],
        },
        {
          mechanic: 'cofrinho',
          answer: 4,
          whys: whys(
            [3, 'Em três dias o cofrinho tem seis: falta uma para a bola.'],
            [5, 'No quarto dia já tem oito: dá para comprar antes.'],
          ),
          explanation: 'Dois, quatro, seis, oito: seis ainda não paga sete, então são quatro dias.',
        },
      ),
    ],
  },
  {
    ...stop(6, 'agora-ou-depois'),
    rounds: [
      round(
        'Você quer a pipa. Ela custa quatro. Hoje é melhor comprar o pirulito ou guardar?',
        'Hoje você tem duas moedinhas. Amanhã chegam mais duas. Dá para a pipa se você guardar?',
        {
          mechanic: 'cofrinho',
          income: [2, 2],
          target: 'pipa',
          items: [
            { id: 'pipa', product: 'pipa', price: 4 },
            { id: 'pirulito', product: 'pirulito', price: 2 },
          ],
        },
        {
          mechanic: 'cofrinho',
          explanation: 'Isso! Duas de hoje e duas de amanhã: quatro moedinhas. A pipa é sua!',
        },
      ),
      round(
        'Amanhã vai chover. Junte três moedinhas para o guarda-chuva.',
        'Hoje você tem duas moedinhas. Amanhã chega mais uma. Guarde as de hoje.',
        {
          mechanic: 'cofrinho',
          income: [2, 1],
          target: 'guardachuva',
          items: [
            { id: 'guardachuva', product: 'guardachuva', price: 3 },
            { id: 'sorvete', product: 'sorvete', price: 2 },
          ],
        },
        {
          mechanic: 'cofrinho',
          explanation:
            'Isso! Duas de hoje e uma de amanhã: três moedinhas. Você não vai se molhar!',
        },
      ),
      round(
        'Junte quatro moedinhas para o bolo da festa.',
        'Guarde um dia de cada vez. Conte as moedinhas do cofrinho.',
        {
          mechanic: 'cofrinho',
          income: [1, 1, 2],
          target: 'bolo',
          items: [
            { id: 'bolo', product: 'bolo', price: 4 },
            { id: 'pirulito', product: 'pirulito', price: 1 },
            { id: 'sorvete', product: 'sorvete', price: 2 },
          ],
        },
        {
          mechanic: 'cofrinho',
          explanation:
            'Guardando tudo: uma, mais uma, mais duas. No terceiro dia, quatro moedinhas pagam o bolo.',
        },
      ),
    ],
  },
  {
    ...stop(7, 'cada-moedinha-num-lugar'),
    rounds: [
      round(
        'Ponha duas no pote do lanche e duas no pote do brincar. O que sobrar vai para o cofrinho.',
        'Encha primeiro o lanche e o brincar. O que sobrar vai para o cofrinho.',
        {
          mechanic: 'potes',
          coins: 5,
          jars: [
            { kind: 'lanche', product: 'suco', need: 2 },
            { kind: 'brincar', product: 'pipa', need: 2 },
            { kind: 'guardar' },
          ],
        },
        {
          mechanic: 'potes',
          accept: [[2, 2, 1]],
          explanation: 'Duas no lanche, duas no brincar e uma guardada no cofrinho.',
        },
      ),
      round(
        'Agora são seis. Ponha duas no pote do lanche e uma no pote do brincar. O que sobrar vai para o cofrinho.',
        'Depois do lanche e do brincar, conte as que sobraram para o cofrinho.',
        {
          mechanic: 'potes',
          coins: 6,
          jars: [
            { kind: 'lanche', product: 'pao', need: 2 },
            { kind: 'brincar', product: 'pirulito', need: 1 },
            { kind: 'guardar' },
          ],
        },
        {
          mechanic: 'potes',
          accept: [[2, 1, 3]],
          explanation: 'Duas no lanche, uma no brincar e três guardadas no cofrinho.',
        },
      ),
      round(
        'Você tem quatro moedinhas. Primeiro pague a maçã, que custa duas. Guarde o resto.',
        'O lanche vem primeiro. O que sobra pode ir para a pipa ou para o cofrinho.',
        {
          mechanic: 'potes',
          coins: 4,
          jars: [
            { kind: 'lanche', product: 'maca', need: 2 },
            { kind: 'brincar', product: 'pipa', need: 3 },
            { kind: 'guardar' },
          ],
        },
        {
          mechanic: 'potes',
          accept: [
            [2, 0, 2],
            [2, 1, 1],
            [2, 2, 0],
          ],
          explanation:
            'Duas para o lanche primeiro. As outras duas podem começar a pipa ou ir para o cofrinho.',
        },
      ),
    ],
  },
  {
    ...stop(8, 'lista-do-lanche'),
    rounds: [
      round(
        'A lista tem banana e suco. Compre só o que está na lista.',
        'Olhe a lista: banana e suco. O pirulito está nela?',
        {
          mechanic: 'mercado',
          coins: 4,
          goal: 'pedido',
          order: ['banana', 'suco'],
          items: [
            { id: 'banana', product: 'banana', price: 1 },
            { id: 'suco', product: 'suco', price: 2 },
            { id: 'pirulito', product: 'pirulito', price: 1 },
          ],
          theme: 'lista',
        },
        {
          mechanic: 'mercado',
          notes: notes(['pirulito', 'O pirulito não está na lista do lanche.']),
          explanation: 'Banana e suco: três moedinhas, e o pirulito fica na barraca.',
        },
      ),
      round(
        'Agora a lista é maior: pão, suco e maçã. Compre só a lista e conte o que sobrou.',
        'O sorvete está na lista? Pão custa duas, suco duas e maçã uma.',
        {
          mechanic: 'mercado',
          coins: 6,
          goal: 'pedido',
          order: ['pao', 'suco', 'maca'],
          items: [
            { id: 'pao', product: 'pao', price: 2 },
            { id: 'suco', product: 'suco', price: 2 },
            { id: 'maca', product: 'maca', price: 1 },
            { id: 'sorvete', product: 'sorvete', price: 2 },
          ],
          ask: 'sobra',
          options: [0, 1, 2],
          theme: 'lista',
        },
        {
          mechanic: 'mercado',
          whys: whys(
            [0, 'A lista custa cinco: das seis, ainda sobra.'],
            [2, 'Conte de novo: o pão e o suco custam duas cada um.'],
          ),
          notes: notes(['sorvete', 'O sorvete é gostoso, mas não está na lista de hoje.']),
          explanation: 'Pão, suco e maçã custam cinco. Das seis, sobra uma.',
        },
      ),
      round(
        'Agora é você quem faz a lista! Três coisas diferentes que cabem em cinco moedinhas.',
        'Procure as coisas mais baratas e some as bolinhas.',
        {
          mechanic: 'mercado',
          coins: 5,
          goal: 'caber',
          pick: 3,
          items: [
            { id: 'maca', product: 'maca', price: 1 },
            { id: 'banana', product: 'banana', price: 1 },
            { id: 'pao', product: 'pao', price: 2 },
            { id: 'suco', product: 'suco', price: 2 },
            { id: 'pirulito', product: 'pirulito', price: 1 },
            { id: 'bolo', product: 'bolo', price: 3 },
          ],
          theme: 'lista',
        },
        {
          mechanic: 'mercado',
          explanation: 'Três coisas que juntas custam até cinco moedinhas.',
        },
      ),
    ],
  },
  {
    ...stop(9, 'desafio-da-faisca'),
    rounds: [
      round(
        'Seis moedinhas para dois presentes diferentes. Quais cabem?',
        'Some os dois preços. Precisa dar seis ou menos.',
        {
          mechanic: 'mercado',
          coins: 6,
          goal: 'caber',
          pick: 2,
          items: [
            { id: 'pipa', product: 'pipa', price: 2 },
            { id: 'carrinho', product: 'carrinho', price: 3 },
            { id: 'bola', product: 'bola', price: 4 },
            { id: 'bolo', product: 'bolo', price: 3 },
          ],
          theme: 'presente',
        },
        {
          mechanic: 'mercado',
          explanation: 'Dois presentes que juntos custam até seis moedinhas.',
        },
      ),
      round(
        'Duas bananas, gastando o mínimo. Depois conte o que sobrou.',
        'A banana custa uma na barraca da Lua. Duas bananas, quanto fica?',
        {
          mechanic: 'mercado',
          coins: 4,
          goal: 'sobrar',
          order: ['banana', 'banana'],
          items: [
            { id: 'banana-sol', product: 'banana', price: 2, stall: 'sol' },
            { id: 'banana-lua', product: 'banana', price: 1, stall: 'lua' },
          ],
          ask: 'sobra',
          options: [0, 1, 2],
        },
        {
          mechanic: 'mercado',
          whys: whys(
            [0, 'Na Lua, duas bananas custam duas moedinhas. Das quatro, ainda sobra.'],
            [1, 'Conte as duas bananas da Lua: uma mais uma.'],
          ),
          explanation: 'Duas bananas na Lua custam duas moedinhas. Das quatro, sobram duas.',
        },
      ),
      round(
        'O desafio final: o carrinho custa oito. Chegam três moedinhas por dia. Em quantos dias dá?',
        'Conte de três em três: três, seis… E depois?',
        {
          mechanic: 'cofrinho',
          income: [3, 3, 3, 3],
          target: 'carrinho',
          items: [{ id: 'carrinho', product: 'carrinho', price: 8 }],
          ask: 'dias',
          options: [2, 3, 4],
        },
        {
          mechanic: 'cofrinho',
          answer: 3,
          whys: whys(
            [2, 'Em dois dias o cofrinho tem seis: ainda falta para o carrinho.'],
            [4, 'No terceiro dia já tem nove: dá para comprar antes.'],
          ),
          explanation: 'Três, seis, nove: no terceiro dia o cofrinho passa de oito.',
        },
      ),
    ],
  },
]
