import { EXPLORADOR_MECHANIC_GUIDE } from './explorador'
import type { FaiscaGameMechanic } from './schemas'

export { FAISCA_BASICO_ISLANDS, FAISCA_BASICO_STOPS, type FaiscaBasicoStop } from './trilha-basico'

/** O que cada mecânica treina, para o adulto que acompanha (a "gaveta" da abertura no Kids). */
export const FAISCA_GAME_MECHANIC_GUIDE: Readonly<
  Record<FaiscaGameMechanic, Readonly<{ skill: string; home: string }>>
> = {
  ninhos: {
    skill: 'Contar um a um',
    home: 'Ligar cada coisa a um lugar é a base de contar sem pular nem repetir. Pergunte: como você sabe que não contou duas vezes?',
  },
  barquinho: {
    skill: 'Juntar e retirar',
    home: 'Prever antes de ver treina pensar na mudança, não só contar. Peça para a criança dizer o número antes de os sapos pularem.',
  },
  balanca: {
    skill: 'Deixar igual',
    home: 'Igualar grupos prepara para a ideia de metade e de diferença. Pergunte: dava para fazer com menos passadas?',
  },
  colar: {
    skill: 'Padrões',
    home: 'Achar o pedaço que se repete é o começo de prever o que vem depois. Cantem juntos o padrão em voz alta.',
  },
  encaixe: {
    skill: 'Formas que giram',
    home: 'Girar uma forma na cabeça é uma habilidade de visualização. Pergunte antes de girar: quantas vezes vai precisar?',
  },
  caminho: {
    skill: 'Caminhos',
    home: 'Planejar os passos antes de andar é pensar como quem programa. Peça para a criança mostrar o caminho com o dedo primeiro.',
  },
  montagem: {
    skill: 'Montar figuras',
    home: 'Ver uma figura como soma de partes ajuda a contar áreas e a resolver quebra-cabeças. Pergunte: e se a peça girasse?',
  },
  medir: {
    skill: 'Medir',
    home: 'Para comparar tamanhos, as duas coisas começam do mesmo lugar. Brinque de medir objetos da casa encostados na parede.',
  },
  sequencia: {
    skill: 'Tempo e sequência',
    home: 'Ordenar acontecimentos é contar uma história com começo, meio e fim. Peça para a criança contar a história com as figuras.',
  },
  pistas: {
    skill: 'Pistas',
    home: 'Eliminar o que não serve é um jeito poderoso de pensar. Pergunte: por que você riscou esse?',
  },
  sorteio: {
    skill: 'Chance',
    home: 'Com certeza, pode ser e não tem como são as primeiras ideias de chance. Brinquem com um saquinho de verdade e prevejam juntos.',
  },
  desenho: {
    skill: 'Desenhar o raciocínio',
    home: 'Desenhar é um jeito de explicar o que pensou, sem precisar escrever. Peça para a criança contar o que desenhou.',
  },
  cubos3d: {
    skill: 'Desafio extra em 3D',
    home: 'Contar o que não se vê pede imaginar o espaço. Montem torres com blocos e contem juntos, inclusive os de baixo.',
  },
  espelho: {
    skill: 'Espelho',
    home: 'No espelho, a figura fica virada, não copiada. Dobrem um papel, cortem um pedacinho e abram juntos para ver.',
  },
  roda: {
    skill: 'Dias da semana',
    home: 'Os dias andam em roda: depois de sábado vem domingo de novo. Contem nos dedos os dias até um passeio da família.',
  },
  casas: {
    skill: 'Juntar pistas',
    home: 'Usar duas pistas ao mesmo tempo, inclusive as que dizem “não”, é o coração da lógica. Pergunte: o que essa pista proíbe?',
  },
  combinacoes: {
    skill: 'Combinar',
    home: 'Arrumar as escolhas numa tabela ajuda a não esquecer nenhuma e a não repetir. Montem roupas de boneca juntos e contem.',
  },
  filas: {
    skill: 'Fazer pares para comparar',
    home: 'Uma fila comprida pode ter menos gente. Ligar um de cada lado mostra quem sobra, sem contar. Façam pares com talheres e pratos.',
  },
  malha: {
    skill: 'Padrões que crescem',
    home: 'Descobrir o que a figura ganha de uma vez para a outra deixa prever as próximas. Pergunte: e a figura seguinte?',
  },
  molduras: {
    skill: 'Achar todos sem repetir',
    home: 'Contar figuras escondidas pede ordem: primeiro as pequenas, depois as grandes. Pergunte: como sabe que achou todas?',
  },
  dominos: {
    skill: 'Cobrir ou mostrar que não dá',
    home: 'Cada dominó cobre duas casas. Com um número ímpar de casas, sempre sobra uma: às vezes a resposta é “não dá”.',
  },
  regua: {
    skill: 'Medir com a régua',
    home: 'Medir é contar os pulinhos de marca em marca, não ler o número da ponta. Meçam começando no 3 em vez do zero.',
  },
  contorno: {
    skill: 'A volta da figura',
    home: 'Figuras com os mesmos quadradinhos podem ter voltas diferentes. Contem os lados com o dedo, um pedacinho de cada vez.',
  },
  noites: {
    skill: 'Contar o tempo',
    home: 'Quantas noites até o passeio? Contem as noites, não os dias. Às vezes há duas respostas certas.',
  },
  tocaaqui: {
    skill: 'Contar duplas',
    home: 'Cada dupla conta uma vez só. Desenhem os amigos em roda e liguem cada dupla com um traço.',
  },
  fotos: {
    skill: 'Todas as ordens',
    home: 'Arrumar por quem vai na frente ajuda a achar todas as ordens sem repetir. Brinquem de fila com três bonecos.',
  },
  moldes: {
    skill: 'Moldes do cubo',
    home: 'Nem todo papel de seis quadrados dobra numa caixa. Recortem moldes e dobrem para ver qual fecha.',
  },
  // Explorador: cada mecânica traz o seu texto (pasta `explorador/`).
  ...EXPLORADOR_MECHANIC_GUIDE,
  mercado: {
    skill: 'Pagar com moedinhas',
    home: 'Brinquem de feirinha com tampinhas: cada coisa custa algumas moedinhas. Pergunte: dá para levar? Sobra quanto?',
  },
  mochila: {
    skill: 'Preciso ou quero',
    home: 'Antes de sair, arrumem a bolsa juntos. Pergunte: isto a gente precisa agora ou só quer?',
  },
  cofrinho: {
    skill: 'Guardar para depois',
    home: 'Guardar um pouco de cada vez ajuda a comprar algo maior. Contem juntos quantos dias faltam no cofrinho.',
  },
  fin_realizador: {
    skill: 'Avaliar decisões financeiras com dados e fontes',
    home: 'Simule uma mudança no orçamento. Que evidência faria você rever a decisão?',
  },
  fin_visionario: {
    skill: 'Comparar cenários e defender decisões financeiras com evidências',
    home: 'Mude uma condição do projeto. Quais dados fariam você rever a proposta?',
  },
  fin_arquiteto: {
    skill: 'Modelar escolhas financeiras e argumentar a partir de evidências',
    home: 'Compare dois testes. Que condição mudaria sua decisão?',
  },
  fin_inventor: {
    skill: 'Investigar escolhas financeiras e justificar decisões',
    home: 'Peça uma previsão e compare dois testes no caderno. Qual dado mudou a conclusão?',
  },
  fin_construtor: {
    skill: 'Planejar, comparar e conferir valores',
    home: 'Mude um preço ou um prazo e peça à criança para mostrar como a escolha muda.',
  },
  vila: {
    skill: 'Comparar escolhas e conferir valores',
    home: 'Usem moedas de brincadeira e mostrem o que mudou.',
  },
  decisoes: {
    skill: 'Prever e conferir uma escolha',
    home: 'Usem fichas para mostrar o que mudou depois da escolha.',
  },
  planejamento: {
    skill: 'Escolher e rever um plano',
    home: 'Usem tampinhas para testar uma escolha e depois mudem o preço ou o dia.',
  },
  potes: {
    skill: 'Cada moedinha num lugar',
    home: 'Três potes em casa (lanche, brincar e guardar) mostram para onde vai cada moedinha. Dividam juntos.',
  },
}
