/**
 * As páginas de cada jogo da Faísca (proposta "A tela é o jogo", canvas de 15/12/2026): a fala do
 * Zappy na abertura, o resumo de cada rodada e o texto da gaveta "Para o adulto", próprios de cada
 * parada. Dados PÚBLICOS: nada aqui diz a resposta de uma rodada. O teste
 * `activity-games-paginas.test.ts` confere que toda parada das duas trilhas tem a sua página.
 *
 * A chave é o nível da trilha e o número da parada (os mesmos de `basico.ts` e `intermediario.ts`).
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
    rodadas: ['Cubra o quadrado', 'Outras duas peças', 'Três peças, uma gira'],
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
    rodadas: ['Qual é a maior?', 'Quantos blocos a mais?', 'Olhe bem antes de medir'],
    ajudar: [
      'Lembre que, para comparar, as duas começam do mesmo lugar.',
      'Peça para a criança contar os blocos que passam da outra cobrinha.',
      'Em casa, meçam objetos encostados na parede.',
    ],
    observar: [
      'Responde só de olhar ou encosta as duas antes?',
      'Na rodada 3, desconfia da cobrinha que parece maior?',
    ],
  },
  9: {
    fala: 'Toda história tem começo, meio e fim. Coloque as figuras na ordem!',
    rodadas: ['A plantinha cresce', 'O dia do Zappy', 'Uma figura não é daqui'],
    ajudar: [
      'Peça para a criança contar a história com as figuras, em voz alta.',
      'Pergunte: “O que aconteceu antes disso?”.',
      'Na rodada 3, pergunte qual figura não combina com a história.',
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
      'Use as palavras certeza, pode ser e impossível no dia a dia.',
      'Brinquem com um saquinho de verdade e prevejam juntos.',
    ],
    observar: [
      'Olha o que tem no saquinho ou responde pelo que gostaria que saísse?',
      'Na rodada 3, sabe o que tirar para ter certeza?',
    ],
  },
  12: {
    fala: 'Desenhe com o dedo para mostrar o que você pensou!',
    rodadas: ['Rodinhas de duas maçãs', 'Rodinhas de três estrelas', 'Ligue os pares'],
    ajudar: [
      'Peça para a criança contar o que desenhou.',
      'Se a rodinha não der certo, ela pode apagar e tentar de novo.',
      'Pergunte: “Sobrou alguém sem rodinha? E sem par?”.',
    ],
    observar: [
      'Faz rodinhas do tamanho pedido, contando antes de fechar?',
      'Na rodada 3, liga um a um até sobrar alguém?',
    ],
  },
  13: {
    fala: 'Quantos cubinhos tem aqui? Gire, separe e não esqueça os escondidos!',
    rodadas: ['Uma torre', 'Uma escada', 'Um cubão'],
    ajudar: [
      'Peça para a criança girar a construção antes de contar.',
      'Pergunte: “Tem cubinho embaixo? E atrás?”.',
      'Montem torres com blocos e contem juntos, inclusive os de baixo.',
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
    rodadas: ['Duas para cada um', 'Faltam minhocas?', 'Cartão A–E'],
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
    rodadas: ['Entram e saem', 'Uma parada com tudo', 'Cartão A–E'],
    ajudar: [
      'Contem a viagem juntos, parada por parada.',
      'Pergunte: “Nessa parada o ônibus ficou com mais ou com menos?”.',
      'No cartão, pergunte quantos havia antes da última parada.',
    ],
    observar: ['Lembra o que aconteceu em cada parada?', 'No cartão, pensa de trás para frente?'],
  },
  3: {
    fala: 'Uma melancia pesa como três maçãs. Você deixa a balança reta?',
    rodadas: ['Maçãs pela melancia', 'Melancia e maçãs juntas', 'Cartão A–E'],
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
    rodadas: ['O vagão da bandeira', 'Um pedaço maior', 'Cartão A–E'],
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
    rodadas: ['Uma cor', 'Duas cores', 'Cartão A–E'],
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
    rodadas: ['Passe pela maçã', 'Maçã e flor, menos setas', 'Cartão A–E'],
    ajudar: [
      'Peça para mostrar o caminho com o dedo, passando pela maçã.',
      'Se o Zappy errar, pergunte em que passo ele saiu do caminho.',
      'Na rodada 2, contem as setas juntos: dá para usar menos?',
    ],
    observar: ['Planeja as paradas antes de montar?', 'No cartão, segue as setas uma por uma?'],
  },
  7: {
    fala: 'Cubra o lugar tracejado. Cuidado: nem todas as peças servem!',
    rodadas: ['Escolha as peças', 'Um cantinho ocupado', 'Cartão A–E'],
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
    rodadas: ['Pequenos e grandes', 'Qual é mais comprida?', 'Cartão A–E'],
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
    rodadas: ['Daqui a dois dias', 'Virando a semana', 'Cartão A–E'],
    ajudar: [
      'Contem os dias juntos, um passo de cada vez.',
      'Lembre que depois de sábado vem domingo de novo.',
      'Contem nos dedos os dias até um passeio da família.',
    ],
    observar: [
      'Começa a contar no dia seguinte ou no próprio dia?',
      'Sabe o que vem depois de sábado?',
    ],
  },
  10: {
    fala: 'Cada um mora numa casa. Ouça as pistas e leve todos para o lugar certo!',
    rodadas: ['Pistas que dizem sim', 'Pistas que dizem não', 'Cartão A–E'],
    ajudar: [
      'Toque numa pista e pergunte o que ela permite e o que ela proíbe.',
      'Comece pela pista mais certa, a que diz uma casa só.',
      'Se errar, peça para olhar a pista vermelha.',
    ],
    observar: ['Usa as duas pistas ao mesmo tempo?', 'Entende as pistas que dizem “não”?'],
  },
  11: {
    fala: 'Dois saquinhos, estrelas e luas. Onde é mais fácil tirar estrela?',
    rodadas: ['Qual saquinho?', 'A mesma chance', 'Cartão A–E'],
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
    rodadas: ['Todas as roupas', 'Mais uma camiseta', 'Cartão A–E'],
    ajudar: [
      'Peça para usar uma camiseta com cada calça, uma de cada vez.',
      'Olhem o álbum juntos: tem foto repetida? Falta alguma?',
      'Montem roupas de boneca e contem as combinações.',
    ],
    observar: ['Segue uma ordem ou escolhe ao acaso?', 'Percebe quando uma foto se repete?'],
  },
  13: {
    fala: 'Quantos cubinhos faltam para virar um cubão? Gire e olhe atrás!',
    rodadas: ['Os buracos tracejados', 'Um bloco comprido', 'Cartão A–E'],
    ajudar: [
      'Peça para girar a construção e olhar todos os lados.',
      'Pergunte quantos cubinhos tem o cubão inteiro.',
      'Montem com blocos de verdade e contem os que faltam.',
    ],
    observar: ['Conta os buracos de trás também?', 'Pensa no cubão inteiro menos o que já tem?'],
  },
}

export const FAISCA_PAGINAS: Readonly<
  Record<'basico' | 'intermediario', Readonly<Record<number, FaiscaPagina>>>
> = { basico: BASICO, intermediario: INTERMEDIARIO }

/** A página de uma parada da trilha, ou `null` fora da trilha. */
export function faiscaPagina(level: 'basico' | 'intermediario', stop: number): FaiscaPagina | null {
  return FAISCA_PAGINAS[level][stop] ?? null
}
