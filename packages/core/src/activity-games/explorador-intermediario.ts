import { EXPLORADOR_ANO_ISLANDS, paradasDoAno } from './explorador-ano'
import type { FaiscaTrailStop } from './intermediario'

/**
 * A trilha PÚBLICA da Matemática · Explorador · Intermediário (versão 2, proposta do canvas
 * “Matemática · Explorador · Intermediário — proposta interativa”): os mesmos oito acampamentos do
 * curso “Detetives dos números e das formas” e 32 paradas, uma por aula. Como na Faísca, não traz
 * rodada, solução nem o objetivo olímpico.
 *
 * A regra do nível: cada jogo junta duas ideias numa mesma situação e pede um passo a mais
 * (resolver em duas etapas, achar todos ou dois jeitos, ou conferir a resposta do Dedé ou da
 * Debinha), com números até 999 e cada etapa visível no material. `basico` é o jogo do Básico da
 * mesma aula (para rever quando a criança travar).
 */
export const EXPLORADOR_INTERMEDIARIO_ISLANDS = [
  { number: 1, title: 'Contar, comparar e transformar' },
  { number: 2, title: 'Medir e organizar' },
  { number: 3, title: 'Igualdades e caminhos' },
  { number: 4, title: 'Garantir e operar' },
  { number: 5, title: 'Tempo, extremos e números grandes' },
  ...EXPLORADOR_ANO_ISLANDS,
] as const

export const EXPLORADOR_INTERMEDIARIO_STOPS: readonly FaiscaTrailStop[] = [
  {
    number: 1,
    title: 'A fábrica das centenas',
    mechanic: 'centenas',
    island: 1,
    skill: 'Centenas com troca',
    home: 'Palitos em montes de 10 e feixes de 100. Faça uma conta “errada” de propósito e peça para a criança achar o erro com os palitos.',
    basico: 1,
  },
  {
    number: 2,
    title: 'O trem que entra no túnel',
    mechanic: 'tunel',
    island: 1,
    skill: 'Posição longe numa sequência',
    home: 'Façam um colar de 3 cores repetidas. Pergunte a cor da conta 20 antes de chegar lá.',
    basico: 2,
  },
  {
    number: 3,
    title: 'Olhe de frente, olhe de cima',
    mechanic: 'vistas',
    island: 1,
    skill: 'Vistas e cubos escondidos',
    home: 'Empilhem blocos e desenhem de frente e de cima. Dá para mudar a construção e manter o desenho de frente?',
    basico: 3,
  },
  {
    number: 4,
    title: 'Histórias em dois passos',
    mechanic: 'doispassos',
    island: 1,
    skill: 'Problemas de dois passos com desenho',
    home: 'Em fila no corredor: “Você é a 3ª daqui e o papai é o 2º de lá. Quantos entre?”. Desenhem barras antes da conta.',
    basico: 4,
  },
  {
    number: 5,
    title: 'A fita do metro e o troco',
    mechanic: 'metro',
    island: 2,
    skill: 'Reais e centavos, troco e centímetros',
    home: 'Brinquem de lojinha com moedas: o troco se conta “subindo” do preço até a nota.',
    basico: 5,
  },
  {
    number: 6,
    title: 'O robô e as voltas',
    mechanic: 'voltas',
    island: 2,
    skill: 'Direção de quem anda e giros repetidos',
    home: 'A criança desenha comandos para o robô e segue o roteiro. Pode trocar uma seta, testar o efeito e corrigir o programa.',
    basico: 6,
  },
  {
    number: 7,
    title: 'Todas as combinações',
    mechanic: 'combinar',
    island: 2,
    skill: 'Contar sem esquecer e sem repetir',
    home: 'Montem lanches de mentira com 2 pães e 3 recheios e desenhem a árvore.',
    basico: 7,
  },
  {
    number: 8,
    title: 'A pesquisa da escola',
    mechanic: 'pesquisa',
    island: 2,
    skill: 'Tabela de dupla entrada e o valor do meio',
    home: 'A criança pode criar uma pesquisa fictícia sobre frutas e organizar os votos de adultos e crianças numa tabela de duas entradas.',
    basico: 8,
  },
  {
    number: 9,
    title: 'A balança das trocas',
    mechanic: 'trocas',
    island: 3,
    skill: 'Trocas e tirar dos dois lados',
    home: 'Uma balança de cabide e moedas: “2 moedas de 50 centavos valem 1 real: quantas equilibram 3 reais?”.',
    basico: 9,
  },
  {
    number: 10,
    title: 'Contar pelas esquinas',
    mechanic: 'esquinas',
    island: 3,
    skill: 'Contar caminhos sem desenhar todos',
    home: 'Desenhem o quarteirão em papel quadriculado e escrevam os números nas esquinas.',
    basico: 10,
  },
  {
    number: 11,
    title: 'Dobrar, cortar e abrir',
    mechanic: 'dobrar',
    island: 3,
    skill: 'Simetria de dobra e área com recorte',
    home: 'Dobrem papel em quatro, cortem um pedacinho e adivinhem antes de abrir.',
    basico: 11,
  },
  {
    number: 12,
    title: 'A figura lá na frente',
    mechanic: 'lanafrente',
    island: 3,
    skill: 'Regra de figuras que crescem',
    home: 'Montem casinhas de palitos de fósforo e anotem numa tabela: casinhas | palitos.',
    basico: 12,
  },
  {
    number: 13,
    title: 'Certeza com azar',
    mechanic: 'certeza',
    island: 4,
    skill: 'Garantir no pior caso',
    home: 'Meias no escuro: quantas tirar para ter certeza de um par? E de duas da mesma cor?',
    basico: 13,
  },
  {
    number: 14,
    title: 'O cofre das pistas',
    mechanic: 'cofre',
    island: 4,
    skill: 'Pistas com soma, diferença e “todo”',
    home: 'A criança inventa uma regra para a caixa e separa o que pode entrar do que deve ficar de fora.',
    basico: 14,
  },
  {
    number: 15,
    title: 'Agrupar e repartir',
    mechanic: 'agrupar',
    island: 4,
    skill: 'Grupos iguais, resto e comparar',
    home: 'Na cozinha: quantos potes de 6 ovos para 29 ovos? E quantos sobram?',
    basico: 15,
  },
  {
    number: 16,
    title: 'Um quilo de muitos jeitos',
    mechanic: 'quilo',
    island: 4,
    skill: 'Quilo, grama, litro e mililitro',
    home: 'Leiam rótulos no mercado: 500 g, 1 kg, 250 mL. Quantos de 500 g fazem um quilo?',
    basico: 16,
  },
  {
    number: 17,
    title: 'Virar o mês, passar da hora',
    mechanic: 'virada',
    island: 5,
    skill: 'Datas que viram o mês e durações',
    home: 'No relógio de ponteiros da casa: “o desenho começa agora e dura 45 minutos; que horas acaba?”.',
    basico: 17,
  },
  {
    number: 18,
    title: 'Nenhum é melhor',
    mechanic: 'melhor',
    island: 5,
    skill: 'Maior, menor e todos os casos',
    home: 'Com 12 tampinhas, montem todos os retângulos possíveis e contem o contorno.',
    basico: 18,
  },
  ...paradasDoAno('intermediario').map((parada) => ({ ...parada, basico: parada.number })),
]
