import { paginasDoConstrutor } from './construtor-biblioteca'
import {
  EXPLORADOR_AVANCADO_PAGINAS,
  EXPLORADOR_BASICO_PAGINAS,
  EXPLORADOR_INTERMEDIARIO_PAGINAS,
} from './explorador-paginas'
import { PAGINAS_AVANCADAS } from './financas-avancado'
import { PAGINAS_FINANCEIRAS } from './financas-intermediario'
/**
 * As páginas de cada jogo da Faísca (proposta "A tela é o jogo", canvas de 15/12/2026): a fala do
 * Zappy na abertura, o resumo de cada rodada e o texto da gaveta "Para o adulto", próprios de cada
 * parada. Dados PÚBLICOS: nada aqui diz a resposta de uma rodada. O teste
 * `activity-games-paginas.test.ts` confere que toda parada das trilhas tem a sua página.
 *
 * A chave é o nível da trilha e o número da parada (os mesmos de `basico.ts`, `intermediario.ts` e `avancado.ts`).
 */
export type FaiscaPagina = Readonly<{
  /** O que o Zappy diz na abertura: o convite do jogo, sem a resposta. */
  fala: string
  /** Uma linha por rodada, para a criança ver o que vem (curta: cabe em três colunas no celular). */
  rodadas: readonly [string, string, string]
  /** Como ajudar sem dar a resposta. */
  ajudar: readonly string[]
  /** O que observar enquanto a criança joga. */
  observar: readonly string[]
}>

const BASICO: Readonly<Record<number, FaiscaPagina>> = {
  1: {
    fala: 'Os passarinhos querem dormir! Leve cada um para um ninho e conte com o Zappy.',
    rodadas: [
      'Um passarinho em cada ninho',
      'Mais passarinhos que ninhos',
      'Quantos ninhos faltam?',
    ],
    ajudar: [
      'Peça para a criança encostar o dedo em cada passarinho enquanto conta.',
      'Se ela errar, conte junto, apontando um ninho de cada vez.',
      'A Dica ajuda sem contar por ela; usar a Dica fica registrado como ajuda.',
    ],
    observar: [
      'Conta cada passarinho uma vez só, sem pular nem repetir?',
      'Percebe que quem ficou de fora é quem está sem ninho?',
    ],
  },
  2: {
    fala: 'Os sapos vão pular para o barco. Você adivinha quantos ficam?',
    rodadas: ['Sapos entram no barco', 'Sapos saem do barco', 'Entram e saem juntos'],
    ajudar: [
      'Peça para a criança dizer o número antes de os sapos pularem.',
      'Se errar, pergunte: “Quantos pularam? Entraram ou saíram?”.',
      'A Dica ajuda sem contar por ela; usar a Dica fica registrado como ajuda.',
    ],
    observar: [
      'Conta todos de novo ou continua a partir do que já estava no barco?',
      'Na rodada 3, lembra de tirar os que saíram?',
    ],
  },
  3: {
    fala: 'A balança está torta! Passe maçãs de um prato para o outro até ela ficar reta.',
    rodadas: ['Deixe a balança reta', 'Mais maçãs de um lado', 'Com o menor número de passadas'],
    ajudar: [
      'Pergunte qual prato está mais pesado antes de mexer.',
      'Depois de cada passada, peça para olhar a balança de novo.',
      'Na rodada 3, pergunte: “Dava para fazer com menos?”.',
    ],
    observar: [
      'Tira do prato mais pesado ou mexe ao acaso?',
      'Conta as maçãs dos dois lados para comparar?',
    ],
  },
  4: {
    fala: 'O colar se repete: sol, lua, sol, lua… Que conta vem agora?',
    rodadas: ['Que conta vem agora?', 'Complete e corte o pedaço', 'O que a folha esconde?'],
    ajudar: [
      'Cantem o colar em voz alta, conta por conta.',
      'Se travar, peça para a criança achar onde o colar começa de novo.',
      'A Dica ajuda sem dar a resposta; usar a Dica fica registrado como ajuda.',
    ],
    observar: [
      'Acha o pedaço que se repete ou olha só a última conta?',
      'Na rodada 3, continua o padrão por baixo da folha?',
    ],
  },
  5: {
    fala: 'Essa peça quer entrar no buraco. Gire e veja se ela encaixa!',
    rodadas: ['Gire e encaixe', 'Quantas vezes girar?', 'Qual das duas cabe?'],
    ajudar: [
      'Antes de girar, pergunte: “Para que lado a ponta precisa ficar?”.',
      'Deixe a criança testar: errar o giro mostra o que mudar.',
      'Com uma peça de verdade (um papel recortado), girem juntos.',
    ],
    observar: [
      'Imagina o giro antes de tocar ou gira até acertar?',
      'Compara as duas peças da rodada 3 pela forma, não pela cor?',
    ],
  },
  6: {
    fala: 'O Zappy quer voltar pra casa! Monte as setas e veja ele voar.',
    rodadas: ['Monte o caminho', 'Desvie das pedras', 'O caminho mais curto'],
    ajudar: [
      'Peça para a criança mostrar o caminho com o dedo antes de montar.',
      'Se o Zappy bater, pergunte em que passo ele saiu do caminho.',
      'Na rodada 3, contem as setas juntos: dá para usar menos?',
    ],
    observar: [
      'Planeja todas as setas ou monta uma de cada vez e testa?',
      'Sabe dizer onde errou quando o Zappy bate?',
    ],
  },
  7: {
    fala: 'Duas peças cobrem o quadrado. Arraste e descubra como!',
    rodadas: ['Cubra o quadrado', 'Outras duas peças', 'Um quadrado maior'],
    ajudar: [
      'Pergunte onde cada peça pode caber antes de arrastar.',
      'Se sobrar buraco, peça para olhar o pedaço que pisca.',
      'Na rodada 3, lembre que a peça pode girar.',
    ],
    observar: [
      'Experimenta posições diferentes ou desiste na primeira?',
      'Percebe que uma peça girada continua sendo a mesma peça?',
    ],
  },
  8: {
    fala: 'Duas cobrinhas querem saber quem é maior. Encoste as duas na parede!',
    rodadas: ['Qual é a maior?', 'Onde cabe mais água?', 'Olhe bem antes de medir'],
    ajudar: [
      'Lembre que, para comparar, as duas começam do mesmo lugar.',
      'Na rodada 2, contem juntos os copos de cada um.',
      'Na rodada 3, peça para contar os blocos que passam da outra cobrinha.',
    ],
    observar: [
      'Responde só de olhar ou encosta as duas antes?',
      'Na rodada 3, desconfia da cobrinha que parece maior?',
    ],
  },
  9: {
    fala: 'Toda história tem começo, meio e fim. Coloque as figuras na ordem!',
    rodadas: ['O dia do Zappy', 'Uma figura não é daqui', 'Três horas no relógio'],
    ajudar: [
      'Peça para a criança contar a história com as figuras, em voz alta.',
      'Pergunte: “O que aconteceu antes disso?”.',
      'Na rodada 2, pergunte qual figura não combina com a história.',
      'Na rodada 3, o ponteiro pequeno mostra a hora.',
    ],
    observar: [
      'Usa palavras de tempo, como antes, depois e no fim?',
      'Percebe a figura que é de outra história?',
    ],
  },
  10: {
    fala: 'Um monstrinho está escondido! Ouça as pistas e risque quem não é.',
    rodadas: ['Duas pistas', 'Três pistas', 'Uma pista não ajuda'],
    ajudar: [
      'Toque numa pista e pergunte: “Quem não combina com ela?”.',
      'Depois de cada risco, pergunte por que riscou aquele.',
      'Na rodada 3, pergunte qual pista não tirou ninguém.',
    ],
    observar: [
      'Usa uma pista de cada vez ou tenta adivinhar?',
      'Confere as pistas de novo antes de escolher o último?',
    ],
  },
  11: {
    fala: 'O Zappy vai tirar uma coisa do saquinho sem olhar. O que pode sair?',
    rodadas: ['Pode sair ou não?', 'Estrelas e luas juntas', 'Arrume o saquinho'],
    ajudar: [
      'Olhem o saquinho juntos antes de responder: o que tem lá dentro?',
      'Use “com certeza”, “pode ser” e “não tem como” no dia a dia.',
      'Brinquem com um saquinho de verdade e prevejam juntos.',
    ],
    observar: [
      'Olha o que tem no saquinho ou responde pelo que gostaria que saísse?',
      'Na rodada 3, sabe o que tirar para ter certeza?',
    ],
  },
  12: {
    fala: 'Desenhe com o dedo para mostrar o que você pensou!',
    rodadas: ['Rodinhas de duas maçãs', 'O gráfico da votação', 'Ligue os pares'],
    ajudar: [
      'Peça para a criança contar o que desenhou.',
      'Se a rodinha não der certo, ela pode apagar e tentar de novo.',
      'No gráfico, pergunte o que cada carinha quer dizer.',
    ],
    observar: [
      'Faz rodinhas do tamanho pedido, contando antes de fechar?',
      'Na rodada 3, liga um a um até sobrar alguém?',
    ],
  },
  13: {
    fala: 'Quantos cubinhos tem aqui? Gire, separe e não esqueça os escondidos!',
    rodadas: ['Uma torre', 'A barra de dez', 'Um cubão'],
    ajudar: [
      'Peça para a criança girar a construção antes de contar.',
      'Pergunte: “Tem cubinho embaixo? E atrás?”.',
      'Na rodada 2, a barra já vale dez: contem a partir dela.',
    ],
    observar: [
      'Conta só o que vê ou procura os cubinhos escondidos?',
      'Usa o Separar para conferir um por um?',
    ],
  },
}

const INTERMEDIARIO: Readonly<Record<number, FaiscaPagina>> = {
  1: {
    fala: 'Cada filhote come duas minhocas. Dê comida para todos!',
    rodadas: ['Duas para cada um', 'Faltam minhocas?', 'Cartão de desafio'],
    ajudar: [
      'Contem de dois em dois juntos: dois, quatro, seis…',
      'Pergunte quantos filhotes ainda estão com fome.',
      'No cartão, o Testar no brinquedo deixa experimentar antes de escolher.',
    ],
    observar: [
      'Conta de dois em dois ou um por um?',
      'Na rodada 2, percebe quantas minhocas faltam?',
    ],
  },
  2: {
    fala: 'O ônibus da Debinha vai passar pelas paradas. Quantas pessoas chegam no fim?',
    rodadas: ['Entram e saem', 'O número do ônibus', 'Cartão de desafio'],
    ajudar: [
      'Contem a viagem juntos, parada por parada.',
      'Pergunte: “Nessa parada o ônibus ficou com mais ou com menos?”.',
      'No cartão, pergunte quantos havia antes da última parada.',
    ],
    observar: ['Lembra o que aconteceu em cada parada?', 'No cartão, pensa de trás para frente?'],
  },
  3: {
    fala: 'Uma melancia pesa como três maçãs. Você deixa a balança reta?',
    rodadas: ['Maçãs pela melancia', 'Melancia e maçãs juntas', 'Cartão de desafio'],
    ajudar: [
      'Lembre a troca: uma melancia vale três maçãs.',
      'Pergunte qual lado está mais pesado antes de pôr ou tirar.',
      'Brinquem de trocas: uma moeda grande vale quantas pequenas?',
    ],
    observar: [
      'Usa a troca ou só conta as frutas?',
      'Na rodada 2, lembra das maçãs que já estavam do lado da melancia?',
    ],
  },
  4: {
    fala: 'O trem repete as figuras. Descubra o que vai no vagão da bandeira!',
    rodadas: ['O vagão da bandeira', 'Um pedaço maior', 'Cartão de desafio'],
    ajudar: [
      'Digam o trem em voz alta, vagão por vagão.',
      'A tesoura mostra o pedaço que se repete: corte onde ele termina.',
      'Pergunte: “Depois desse pedaço, o que vem de novo?”.',
    ],
    observar: [
      'Acha o pedaço que se repete ou conta um vagão de cada vez?',
      'No cartão, usa o pedaço para não contar todos?',
    ],
  },
  5: {
    fala: 'Uma asa já está pintada. Pinte a outra igual, como no espelho!',
    rodadas: ['Uma cor', 'Duas cores', 'Cartão de desafio'],
    ajudar: [
      'Dobrem um papel, recortem um pedacinho e abram juntos.',
      'Pergunte: “Esse quadradinho está longe ou perto do meio?”.',
      'Se errar, peça para olhar o quadradinho que pisca.',
    ],
    observar: [
      'Copia virando, como no espelho, ou copia igual?',
      'Conta a distância até o meio para achar o par?',
    ],
  },
  6: {
    fala: 'O Zappy quer passar pela maçã antes de chegar em casa. Monte as setas!',
    rodadas: ['Passe pela maçã', 'Maçã e flor, menos setas', 'Cartão de desafio'],
    ajudar: [
      'Peça para mostrar o caminho com o dedo, passando pela maçã.',
      'Se o Zappy errar, pergunte em que passo ele saiu do caminho.',
      'Na rodada 2, contem as setas juntos: dá para usar menos?',
    ],
    observar: ['Planeja as paradas antes de montar?', 'No cartão, segue as setas uma por uma?'],
  },
  7: {
    fala: 'Cubra o lugar tracejado. Cuidado: nem todas as peças servem!',
    rodadas: ['Escolha as peças', 'Um cantinho ocupado', 'Cartão de desafio'],
    ajudar: [
      'Pergunte qual peça tem o tamanho do buraco que sobrou.',
      'Se uma peça sair do tracejado, peça para tentar outra.',
      'Lembre que a peça pode girar.',
    ],
    observar: [
      'Compara o tamanho da peça com o espaço antes de arrastar?',
      'Percebe que sobra peça de propósito?',
    ],
  },
  8: {
    fala: 'Blocos pequenos e grandes medem diferente. Vamos medir com os dois!',
    rodadas: ['Pequenos e grandes', 'Qual é mais comprida?', 'Cartão de desafio'],
    ajudar: [
      'Pergunte quantos pequenos cabem num grande.',
      'Na rodada 2, peça para medir as duas com o mesmo bloco.',
      'Em casa, meçam a mesa com palmos e com pés.',
    ],
    observar: [
      'Compara só os números ou olha o tamanho do bloco?',
      'Mede de novo com o mesmo bloco para comparar?',
    ],
  },
  9: {
    fala: 'Os dias andam em roda. Ande com o Zappy e ache o dia certo!',
    rodadas: ['Virando a semana', 'O dia no calendário', 'Cartão de desafio'],
    ajudar: [
      'Contem os dias juntos, um passo de cada vez.',
      'Lembre que depois de sábado vem domingo de novo.',
      'Na rodada 2, comecem a contar no dia depois de hoje.',
    ],
    observar: [
      'Começa a contar no dia seguinte ou no próprio dia?',
      'Sabe o que vem depois de sábado?',
    ],
  },
  10: {
    fala: 'Cada um mora numa casa. Ouça as pistas e leve todos para o lugar certo!',
    rodadas: ['À direita do gato', 'O presente da casinha', 'Cartão de desafio'],
    ajudar: [
      'Toque numa pista e pergunte o que ela permite e o que ela proíbe.',
      'Comece pela pista mais certa, a que diz uma casa só.',
      'Na rodada 2, peça para tirar primeiro o que tem ponta.',
    ],
    observar: ['Usa as duas pistas ao mesmo tempo?', 'Entende a pista que diz “não”?'],
  },
  11: {
    fala: 'Dois saquinhos, estrelas e luas. Onde é mais fácil tirar estrela?',
    rodadas: ['Qual saquinho?', 'A mesma chance', 'Cartão de desafio'],
    ajudar: [
      'Contem as estrelas e as luas de cada saquinho.',
      'Pergunte: “Tem mais estrela ou mais lua aqui dentro?”.',
      'Brinquem com dois saquinhos de verdade e tirem várias vezes.',
    ],
    observar: [
      'Compara estrelas com luas dentro do mesmo saquinho?',
      'Na rodada 2, sabe o que é ter a mesma chance?',
    ],
  },
  12: {
    fala: 'O Zappy quer se vestir de todos os jeitos. Tire uma foto de cada!',
    rodadas: ['Todas as roupas', 'Mais uma camiseta', 'Cartão de desafio'],
    ajudar: [
      'Peça para usar uma camiseta com cada calça, uma de cada vez.',
      'Olhem o álbum juntos: tem foto repetida? Falta alguma?',
      'Montem roupas de boneca e contem as combinações.',
    ],
    observar: ['Segue uma ordem ou escolhe ao acaso?', 'Percebe quando uma foto se repete?'],
  },
  13: {
    fala: 'Quantos cubinhos faltam para virar um cubão? Gire e olhe atrás!',
    rodadas: ['Quantos faltam para dez?', 'Um bloco comprido', 'Cartão de desafio'],
    ajudar: [
      'Peça para girar a construção e olhar todos os lados.',
      'Pergunte quantos cubinhos tem o cubão inteiro.',
      'Montem com blocos de verdade e contem os que faltam.',
    ],
    observar: ['Conta os buracos de trás também?', 'Pensa no cubão inteiro menos o que já tem?'],
  },
}

const AVANCADO: Readonly<Record<number, FaiscaPagina>> = {
  1: {
    fala: 'Todo mundo quer andar na montanha-russa. Será que ninguém fica de fora?',
    rodadas: ['O mínimo de carrinhos', 'A fila comprida tem mais?', 'Cartão A–E'],
    ajudar: [
      'Pergunte: “Dá para usar menos carrinhos?”.',
      'Na rodada 2, peça para ligar uma criança de cima com uma de baixo, de par em par.',
      'No cartão, lembre que quem sobra também precisa de um carrinho.',
    ],
    observar: [
      'Enche cada carrinho antes de pegar outro?',
      'Acredita no Zappy só porque a fila parece maior, ou liga os pares para conferir?',
    ],
  },
  2: {
    fala: 'O elevador da Debinha sobe parando em cada andar. Você inventa a viagem?',
    rodadas: ['Invente dois jeitos', 'Volte o filme', 'Cartão A–E'],
    ajudar: [
      'Na rodada 1, pergunte: “E se entrar menos gente no primeiro andar?”.',
      'Para voltar o filme, quem saiu volta a entrar e quem entrou sai.',
      'Brinquem de elevador com bonecos e contem juntos a cada andar.',
    ],
    observar: [
      'Inventa um jeito novo ou repete o primeiro?',
      'Na volta, desfaz cada andar ao contrário ou faz a mesma conta da ida?',
    ],
  },
  3: {
    fala: 'No mercado, cada fruta pesa diferente. As balancinhas dão a dica. Vamos equilibrar?',
    rodadas: ['A melancia em maçãs', 'Com menos frutas', 'Cartão A–E'],
    ajudar: [
      'Mostre as balancinhas-dica: o que vale o mesmo que o quê?',
      'Pergunte: “Dá para trocar duas maçãs por uma fruta só?”.',
      'Brinquem de trocas com moedas: quantas pequenas valem uma grande?',
    ],
    observar: [
      'Usa as duas dicas uma depois da outra?',
      'Depois de equilibrar, procura um jeito com menos frutas?',
    ],
  },
  4: {
    fala: 'Esta figura cresce um pouquinho de cada vez. Você descobre como ela cresce?',
    rodadas: ['Pinte a próxima figura', 'Invente um colar', 'Cartão A–E'],
    ajudar: [
      'Peça para comparar uma figura com a seguinte: o que mudou?',
      'No colar, pergunte qual conta do bloco cai na posição da bandeirinha.',
      'Montem figuras que crescem com palitos ou tampinhas.',
    ],
    observar: [
      'Vê o que cada figura ganha ou copia a anterior?',
      'Inventa um colar diferente quando o Zappy pede outro?',
    ],
  },
  5: {
    fala: 'Tem quadrado escondido aqui dentro! Use as molduras para achar todos, sem repetir.',
    rodadas: ['Os quadrados de um quadrado', 'As fileiras de uma faixa', 'Cartão A–E'],
    ajudar: [
      'Sugira começar pelos pequenos e depois passar aos maiores.',
      'Pergunte: “E o quadrado que junta vários?”.',
      'Desenhem uma malha no papel e contornem os quadrados com cores diferentes.',
    ],
    observar: [
      'Segue uma ordem (primeiro os pequenos, depois os grandes) ou procura ao acaso?',
      'Percebe quando um quadrado já foi achado?',
    ],
  },
  6: {
    fala: 'O programa do Zappy tem um defeito. Você conserta e ainda acha outros caminhos?',
    rodadas: ['Troque só uma seta', 'Todos os caminhos', 'Cartão A–E'],
    ajudar: [
      'Peça para mostrar com o dedo onde o Zappy bate antes de trocar uma seta.',
      'Pergunte: “Esse caminho é diferente dos que você já achou?”.',
      'Brinquem de robô no chão da casa, com passos para a frente e para o lado.',
    ],
    observar: [
      'Acha a seta errada ou troca várias de uma vez?',
      'Organiza os caminhos para não repetir nem esquecer nenhum?',
    ],
  },
  7: {
    fala: 'Cada dominó cobre duas casas. Será que sempre dá para cobrir tudo?',
    rodadas: ['Cubra de dois jeitos', 'Dá para cobrir tudo?', 'Cartão A–E'],
    ajudar: [
      'Na rodada 1, peça outro jeito de cobrir: “Dá para começar de outro lado?”.',
      'Na rodada 2, deixe ela tentar bastante antes de apertar “Não dá!”. Não diga que é impossível.',
      'Pergunte: “Por que sempre sobra uma?”. Contar de dois em dois ajuda.',
    ],
    observar: [
      'Acredita no Zappy só porque ele falou, ou testa antes?',
      'No cartão, conta as casas ou tenta cobrir cada figura?',
    ],
  },
  8: {
    fala: 'A régua quebrou e não começa no zero. Ainda dá para medir?',
    rodadas: ['Medir sem o zero', 'A volta da formiga', 'Cartão A–E'],
    ajudar: [
      'Peça para contar os pulinhos entre as marcas, não as marcas.',
      'Na rodada 2, a formiga anda pela borda: contem juntos cada pedacinho.',
      'Meçam coisas de casa com uma régua, começando de outro número.',
    ],
    observar: [
      'Conta os espaços ou lê o número onde a fita acaba?',
      'Percebe que a mesma quantidade de quadradinhos pode ter voltas diferentes?',
    ],
  },
  9: {
    fala: 'Falta pouco para o aniversário! Quantas vezes você vai dormir até lá?',
    rodadas: ['Noites até a festa', 'O mês da festa', 'Cartão A–E'],
    ajudar: [
      'Conte as noites com a criança, uma lua de cada vez.',
      'Na rodada 2, digam os meses em ordem, a partir de março.',
      'Marquem num calendário de verdade quantas noites faltam para uma data da família.',
    ],
    observar: [
      'Conta as noites ou conta os dias, junto com hoje?',
      'Sabe que mês vem depois de março?',
    ],
  },
  10: {
    fala: 'Escolhi um monstrinho. Faça as perguntas certas para descobrir!',
    rodadas: ['Só duas perguntas', 'Uma pista basta?', 'Cartão A–E'],
    ajudar: [
      'Antes de perguntar, pergunte: “Essa pergunta vai tirar alguém?”.',
      'Na rodada 2, peça para mostrar dois jeitos que obedecem à pista.',
      'Brinquem de adivinhar um objeto da sala com poucas perguntas de sim ou não.',
    ],
    observar: [
      'Escolhe perguntas que separam os monstrinhos?',
      'Percebe quando ainda falta pista para saber?',
    ],
  },
  11: {
    fala: 'No escuro não dá para ver. Mas dá para pensar no azar!',
    rodadas: ['Monte a caixa', 'Um par no escuro', 'Cartão A–E'],
    ajudar: [
      'Lembre as palavras: pode acontecer, é certo e é impossível.',
      'Na rodada 2, pergunte: “E se der azar?”.',
      'Brinquem com meias ou tampinhas de duas cores num saco, sem olhar.',
    ],
    observar: ['Monta a caixa pensando em cada regra?', 'Pensa no pior caso ou conta com a sorte?'],
  },
  12: {
    fala: 'Duas listras, três cores. Quantas bandeiras diferentes dá para fazer?',
    rodadas: ['Todas as bandeiras', 'As fotos que faltam', 'Cartão A–E'],
    ajudar: [
      'Sugira fixar a cor de cima e trocar só a de baixo.',
      'Olhem o álbum juntos: tem repetida? Falta alguma?',
      'Montem filas com bonecos e contem os jeitos diferentes.',
    ],
    observar: [
      'Segue uma ordem para não esquecer nenhuma?',
      'Desconfia quando o Zappy diz que achou todas?',
    ],
  },
  13: {
    fala: 'Como o Zappy vê a construção lá de cima? Gire e imagine!',
    rodadas: ['A vista de cima', 'Os moldes que viram caixa', 'Cartão A–E'],
    ajudar: [
      'Peça para girar a construção antes de pintar.',
      'Pergunte: “Lá de cima, dá para ver a altura?”.',
      'Recortem moldes de papel e dobrem juntos para ver quais fecham.',
    ],
    observar: [
      'Pinta só as casas ocupadas, sem contar a altura?',
      'Imagina a dobra antes de apertar Dobrar?',
    ],
  },
}

/** O Básico da Educação financeira: as mesmas regras de página, com moedinhas que valem 1. */
const FINANCAS_BASICO: Readonly<Record<number, FaiscaPagina>> = {
  1: {
    fala: 'Na feirinha, cada moedinha vale uma fruta. Vamos trocar?',
    rodadas: ['Uma moedinha por fruta', 'A nota de dois reais', 'Pão, suco e maçã'],
    ajudar: [
      'Peça para a criança passar uma moedinha de cada vez, contando em voz alta.',
      'Se sobrar moedinha, pergunte: “Ainda dá para levar mais uma fruta?”.',
      'A Dica ajuda sem contar por ela; usar a Dica fica registrado como ajuda.',
    ],
    observar: [
      'Troca uma moedinha por uma fruta, sem pular nem repetir?',
      'Na rodada 3, para quando a lista acaba e conta o que sobrou?',
    ],
  },
  2: {
    fala: 'O piquenique vai começar! Veja o preço de cada coisa e o que cabe nas suas moedinhas.',
    rodadas: [
      'Duas coisas que dá para pagar',
      'Suco e maçã: sobra quanto?',
      'O que cabe nas moedinhas',
    ],
    ajudar: [
      'Antes de pagar, pergunte: “Quanto custa? Quantas moedinhas você tem?”.',
      'Se faltar moedinha, peça para trocar uma coisa por outra mais barata.',
      'Deixe a criança contar as bolinhas do preço com o dedo.',
    ],
    observar: [
      'Olha o preço antes de escolher ou escolhe pelo que mais gosta?',
      'Percebe que coisas diferentes custam moedinhas diferentes?',
    ],
  },
  3: {
    fala: 'A mochila é pequena! Leve só o que você precisa agora.',
    rodadas: ['Vai chover lá fora', 'Hora do lanche', 'Lanche com moedinhas'],
    ajudar: [
      'Pergunte sobre cada coisa: “Precisa agora ou só quer?”.',
      'Lembre a situação: está chovendo, está com fome, vai passear.',
      'Querer não é errado: a conversa é sobre o que vem primeiro.',
    ],
    observar: [
      'Escolhe pela situação ou pelo brinquedo mais bonito?',
      'Consegue dizer por que deixou uma coisa de fora?',
    ],
  },
  4: {
    fala: 'Na barraca do Sol e na barraca da Lua o preço muda. Onde sobra mais moedinha?',
    rodadas: ['Um suco, duas barracas', 'O menor preço', 'Três coisas, sobra quanto?'],
    ajudar: [
      'Peça para olhar o preço nas duas barracas antes de tocar.',
      'Pergunte: “Em qual barraca custa menos?”.',
      'Depois de pagar, contem juntos as moedinhas que sobraram.',
    ],
    observar: [
      'Compara os dois preços ou compra na primeira barraca?',
      'Na rodada 3, escolhe a barraca de cada coisa em separado?',
    ],
  },
  5: {
    fala: 'A bola custa mais do que você tem hoje. Vamos guardar no cofrinho, um dia de cada vez?',
    rodadas: ['Guardar para a bola', 'O carrinho e o sorvete', 'Quantos dias faltam?'],
    ajudar: [
      'Em cada dia, pergunte: “Guardar ou gastar?”.',
      'Mostre quantas moedinhas já tem no cofrinho e quantas faltam.',
      'Se gastar no caminho, conversem sobre o que aconteceu com a bola.',
    ],
    observar: [
      'Lembra do que quer comprar enquanto passa pelos dias?',
      'Na rodada 3, conta os dias de dois em dois?',
    ],
  },
  6: {
    fala: 'Uma coisa pequena agora ou uma maior depois? Você escolhe e o Zappy conta os dias.',
    rodadas: ['O pirulito ou a pipa', 'Vai chover amanhã', 'Esperar pelo bolo'],
    ajudar: [
      'Antes de escolher, pergunte: “E amanhã, o que vai acontecer?”.',
      'Mostre que esperar um dia faz o cofrinho crescer.',
      'Não há castigo em escolher agora: conversem sobre o que valeu mais.',
    ],
    observar: [
      'Consegue esperar um dia para ter algo que quer mais?',
      'Na rodada 2, pensa no que vai precisar amanhã?',
    ],
  },
  7: {
    fala: 'Três potes: lanche, brincar e guardar. Para onde vai cada moedinha?',
    rodadas: ['Lanche e brincar', 'Guardar o que sobra', 'A pipa precisa de três'],
    ajudar: [
      'Comece pelo pote que tem preço: quantas moedinhas o lanche pede?',
      'Pergunte: “Depois do lanche, quantas sobraram para os outros potes?”.',
      'Na rodada 3, há mais de um jeito que dá certo.',
    ],
    observar: [
      'Põe primeiro o que precisa e depois o resto?',
      'Conta o que já está em cada pote antes de pôr mais?',
    ],
  },
  8: {
    fala: 'A lista do lanche já está pronta. Compre só o que está nela!',
    rodadas: ['Três coisas que cabem', 'Pão, suco e maçã', 'Banana e suco: sobra quanto?'],
    ajudar: [
      'Leiam a lista juntos antes de ir à prateleira.',
      'Se pegar algo fora da lista, pergunte: “Isto está na lista?”.',
      'Depois de pagar, contem as moedinhas que sobraram.',
    ],
    observar: ['Consulta a lista enquanto escolhe?', 'Resiste ao sorvete que não está na lista?'],
  },
  9: {
    fala: 'O baú da Faísca! Pague, escolha, guarde e planeje para abrir o tesouro.',
    rodadas: [
      'Dois brinquedos que cabem',
      'Duas bananas mais baratas',
      'Quantos dias de cofrinho?',
    ],
    ajudar: [
      'Lembre o que a criança fez nas ilhas: preço, barraca, cofrinho.',
      'Peça para contar como pensou antes de conferir.',
      'A Dica ajuda sem dar a resposta; usar a Dica fica registrado como ajuda.',
    ],
    observar: [
      'Usa sozinha o que aprendeu nas ilhas?',
      'Explica a escolha com as moedinhas, não só com o gosto?',
    ],
  },
}

export type FaiscaPaginaNivel =
  | 'basico'
  | 'intermediario'
  | 'avancado'
  | 'financas-basico'
  | 'financas-intermediario'
  | 'financas-avancado'

export const FAISCA_PAGINAS: Readonly<
  Record<FaiscaPaginaNivel, Readonly<Record<number, FaiscaPagina>>>
> = {
  basico: BASICO,
  intermediario: INTERMEDIARIO,
  avancado: AVANCADO,
  'financas-basico': FINANCAS_BASICO,
  'financas-avancado': PAGINAS_AVANCADAS,
  'financas-intermediario': PAGINAS_FINANCEIRAS,
}

const CONSTRUTOR_PAGINAS = {
  basico: paginasDoConstrutor('basico'),
  intermediario: paginasDoConstrutor('intermediario'),
  avancado: paginasDoConstrutor('avancado'),
}

/**
 * A página de uma parada da trilha, ou `null` fora da trilha. O Explorador tem as suas páginas em
 * `explorador-paginas.ts`, e as paradas 26 a 39 do Construtor, em `construtor-biblioteca.ts`.
 */
export function faiscaPagina(
  level: FaiscaPaginaNivel,
  stop: number,
  perfil: 'faisca' | 'explorador' | 'construtor' = 'faisca',
): FaiscaPagina | null {
  if (perfil === 'explorador') {
    if (level === 'basico') return EXPLORADOR_BASICO_PAGINAS[stop] ?? null
    if (level === 'intermediario') return EXPLORADOR_INTERMEDIARIO_PAGINAS[stop] ?? null
    if (level === 'avancado') return EXPLORADOR_AVANCADO_PAGINAS[stop] ?? null
    return null
  }
  if (perfil === 'construtor')
    return level === 'basico' || level === 'intermediario' || level === 'avancado'
      ? (CONSTRUTOR_PAGINAS[level][stop] ?? null)
      : null
  return FAISCA_PAGINAS[level][stop] ?? null
}
