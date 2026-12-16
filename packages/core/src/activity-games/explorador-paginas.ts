import type { FaiscaPagina } from './paginas'

/**
 * As páginas dos jogos do Explorador · Básico (canvas de 16/12/2026): a fala do Zappy na
 * abertura, as três rodadas (objeto, desenho, cartão) e a gaveta “Para o adulto”. Dados PÚBLICOS:
 * nada aqui diz a resposta de uma rodada. A chave é o número da parada (`explorador-basico.ts`).
 */
export const EXPLORADOR_BASICO_PAGINAS: Readonly<Record<number, FaiscaPagina>> = {
  1: {
    fala: 'Na loja, as figurinhas vão em envelopes de dez. Vamos arrumar?',
    rodadas: ['Guarde de 10 em 10', 'Dê figurinhas até ficar igual', 'Cartão A–E'],
    ajudar: [
      'Antes de escolher o número, pergunte: “Quantos envelopes fechados? E quantas soltas?”.',
      'Se passar do número na rodada 2, deixe a criança devolver sozinha. Errar e voltar faz parte.',
      'No cartão, “13 unidades” engana. Pergunte: “Dá para fechar mais um envelope?”.',
    ],
    observar: [
      'Conta de 10 em 10 nos envelopes ou volta a contar de 1 em 1?',
      'No cartão, escolhe 413 só juntando os números? Testem no brinquedo juntos.',
    ],
  },
  2: {
    fala: 'O trem tem um pedaço que se repete. Você descobre o que vem depois?',
    rodadas: ['Complete o trem', 'O sapo pula de 5 em 5', 'Cartão A–E'],
    ajudar: [
      'Peça para a criança dizer o pedaço que recomeça em voz alta, como uma música.',
      'O botão “Marcar blocos” ajuda a ver o pedaço; não marque por ela.',
      'Na reta, pergunte: “De quanto em quanto o sapo pula?”.',
    ],
    observar: [
      'Acha o pedaço inteiro ou só a próxima figura?',
      'No cartão, conta de bloco em bloco ou desenha todos os vagões?',
    ],
  },
  3: {
    fala: 'Girar não muda a forma. Será que você reconhece cada uma, mesmo de lado?',
    rodadas: ['Ache todos os quadrados', 'Qual sólido deixou a marca?', 'Cartão A–E'],
    ajudar: [
      'Tocar numa forma mostra os lados; peça para a criança comparar os risquinhos.',
      'Pergunte: “Se a gente girar, ela continua quadrada?”.',
      'Recortem um L de papel e girem na mesa antes do cartão.',
    ],
    observar: [
      'Deixa o quadrado girado de fora por parecer losango?',
      'Diferencia a peça girada da peça virada no espelho?',
    ],
  },
  4: {
    fala: 'Desenhar a história ajuda a pensar. Vamos montar as barras?',
    rodadas: ['Quantas balas o Beto tem?', 'Juntos têm 12', 'Cartão A–E'],
    ajudar: [
      'Peça para a criança contar a história com as barras, apontando cada parte.',
      'Pergunte: “Onde fica a parte a mais?”.',
      'Deixe ajustar e conferir quantas vezes quiser; não diga o número.',
    ],
    observar: [
      'Alinha as barras no mesmo começo?',
      'Responde só a parte a mais quando a pergunta é o total?',
    ],
  },
  5: {
    fala: 'Qual fita é mais comprida? Cuidado: nem sempre a que parece!',
    rodadas: ['Qual fita é maior?', 'A fita na régua', 'Cartão A–E'],
    ajudar: [
      'Pergunte: “As duas começam no mesmo lugar?”.',
      'Na régua, peça para contar os espaços, não as marcas.',
      'Meçam um lápis de verdade começando do 2.',
    ],
    observar: [
      'Escolhe pela ponta da fita sem encostar na parede?',
      'Lê só o número onde a fita termina?',
    ],
  },
  6: {
    fala: 'O robô só entende Frente, Direita e Esquerda. Para onde ele vai?',
    rodadas: ['Leve o robô à padaria', 'O robô de frente para você', 'Cartão A–E'],
    ajudar: [
      'Brinquem de robô de verdade: a criança dá os comandos e você anda.',
      'Pergunte: “A direita de quem? Do robô ou sua?”.',
      'Deixe ela ver o robô andar e errar antes de mudar o programa.',
    ],
    observar: [
      'Troca direita e esquerda quando o robô está de frente?',
      'Planeja o programa inteiro ou faz um passo de cada vez?',
    ],
  },
  7: {
    fala: 'Cada bicho com cada chapéu. Quantas fotos diferentes dá para tirar?',
    rodadas: ['Tire todas as fotos', 'Os sorvetes da tabela', 'Cartão A–E'],
    ajudar: [
      'Pergunte: “Como saber que não esqueceu nenhuma?”.',
      'Mostre que o botão Organizar põe as fotos numa tabela.',
      'Na tabela de sorvetes, leia a placa junto antes de marcar.',
    ],
    observar: [
      'Segue uma ordem ou tira fotos ao acaso?',
      'Lembra da casa proibida ao contar os sorvetes?',
    ],
  },
  8: {
    fala: 'Cada criança votou na sua fruta. Vamos montar o gráfico da turma?',
    rodadas: ['O gráfico das frutas', 'Cada figura vale 2', 'Cartão A–E'],
    ajudar: [
      'Peça para a criança dizer o que a legenda conta.',
      'Pergunte: “Por quantos votos a maçã ganhou?”.',
      'Façam um gráfico de votos da família no papel.',
    ],
    observar: [
      'Olha a legenda antes de completar a coluna?',
      'Na tabela, soma as duas linhas quando a pergunta pede a turma?',
    ],
  },
  9: {
    fala: 'Os sacos são iguais e a balança está reta. Quanto pesa cada saco?',
    rodadas: ['Tire dos dois lados', 'Melões e laranjas', 'Cartão A–E'],
    ajudar: [
      'Pergunte: “Se tirar só de um lado, o que acontece?”.',
      'Deixe a balança pender: ver o erro ajuda a entender.',
      'Brinquem com uma balança de cabide e objetos iguais.',
    ],
    observar: ['Tira o mesmo dos dois lados ou de um lado só?', 'Reparte igual entre os sacos?'],
  },
  10: {
    fala: 'Só vale ir para a direita ou para cima. Quantos caminhos levam à padaria?',
    rodadas: ['Dois caminhos diferentes', 'Desvie das obras', 'Cartão A–E'],
    ajudar: [
      'Peça para mostrar o caminho com o dedo antes de tocar.',
      'Pergunte: “Esse caminho é mesmo diferente do outro?”.',
      'Contem juntos os quarteirões de cada caminho.',
    ],
    observar: [
      'Percebe que caminhos diferentes podem ter o mesmo tamanho?',
      'Procura o desvio mais curto ou o primeiro que acha?',
    ],
  },
  11: {
    fala: 'Cubra a figura sem buraco e sem sobrar. As peças podem girar!',
    rodadas: ['Cubra o retângulo', 'Qual ocupa mais lugar?', 'Cartão A–E'],
    ajudar: [
      'Pergunte: “E se a peça girasse?”.',
      'Na rodada 2, peça para contar os quadradinhos tocando em cada um.',
      'Montem figuras com peças de papel cortado.',
    ],
    observar: [
      'Escolhe a figura mais alta sem contar?',
      'Lembra de tirar o pedaço que saiu no cartão?',
    ],
  },
  12: {
    fala: 'As torres crescem sempre do mesmo jeito. Como fica a próxima?',
    rodadas: ['Monte a figura 4', 'Casinhas de palitos', 'Cartão A–E'],
    ajudar: [
      'Mostre a tabela figura e cubos e pergunte quanto cresce.',
      'Pergunte: “Os quadrados vizinhos dividem algum palito?”.',
      'Montem torres com blocos de verdade.',
    ],
    observar: [
      'Usa a tabela ou conta tudo de novo a cada figura?',
      'Percebe o palito dividido entre duas casinhas?',
    ],
  },
  13: {
    fala: 'Sem olhar, quantas tirar para ter CERTEZA? Pense no azar!',
    rodadas: ['Certeza de uma azul', 'Um par de meias', 'Cartão A–E'],
    ajudar: [
      'Pergunte: “E se der tudo errado, o que sai primeiro?”.',
      'Deixe tirar com azar quantas vezes quiser.',
      'Brinquem com meias de duas cores num saco.',
    ],
    observar: [
      'Confunde “pode vir” com “é certo”?',
      'Pensa nas bolas que NÃO quer antes de responder?',
    ],
  },
  14: {
    fala: 'Cada símbolo esconde um número, sempre o mesmo. Descubra o código!',
    rodadas: ['Os saquinhos de estrela', 'O cofre das três pistas', 'Cartão A–E'],
    ajudar: [
      'Pergunte: “Qual pista dá para resolver primeiro?”.',
      'Lembre que o mesmo símbolo vale sempre o mesmo número.',
      'Inventem códigos com figurinhas em casa.',
    ],
    observar: [
      'Começa pela pista com um símbolo só?',
      'Usa o valor achado para resolver a pista seguinte?',
    ],
  },
  15: {
    fala: 'Na fábrica, os bolinhos vão em bandejas e caixas iguais. Nenhum pode ficar de fora!',
    rodadas: ['Bandejas de 6', 'Caixas de 4', 'Cartão A–E'],
    ajudar: [
      'Pergunte: “E os que sobraram, onde vão?”.',
      'Deixe a criança encher as caixas e ver o que sobra.',
      'Guardem brinquedos em caixas iguais e contem as caixas.',
    ],
    observar: [
      'Esquece da caixa para os que sobram?',
      'Conta de 6 em 6 (ou de 4 em 4) em vez de 1 em 1?',
    ],
  },
  16: {
    fala: 'Qual jarra guarda mais suco? Meça com copos iguais!',
    rodadas: ['Encha as duas jarras', 'Palitos e borrachas', 'Cartão A–E'],
    ajudar: [
      'Pergunte: “Como saber sem olhar só a altura?”.',
      'Na rodada 2, pergunte: “A borracha é maior ou menor que o palito?”.',
      'Meçam a mesa com palmos e com canetas e comparem.',
    ],
    observar: ['Escolhe a jarra alta sem medir?', 'Entende que a unidade menor dá número maior?'],
  },
  17: {
    fala: 'O sapinho pula um dia de cada vez no calendário. Quantos dias faltam?',
    rodadas: ['Até a festa', 'Meia hora no relógio', 'Cartão A–E'],
    ajudar: [
      'Pergunte: “O dia de hoje conta como pulo?”.',
      'No relógio, mostre o arco que pinta o tempo que passou.',
      'Contem no calendário da casa os dias até um passeio.',
    ],
    observar: ['Conta a casa de partida?', 'Sabe que meia hora é metade da volta?'],
  },
  18: {
    fala: 'Com estas cartas, qual é o MAIOR número que você consegue formar?',
    rodadas: ['O maior número', 'O menor número', 'Cartão A–E'],
    ajudar: [
      'Pergunte: “Qual carta vale mais nas dezenas?”.',
      'Depois de acertar, olhem juntos a lista de todos os números possíveis.',
      'Joguem com cartas de 0 a 9: quem forma o maior?',
    ],
    observar: [
      'Põe a maior carta nas dezenas logo de primeira?',
      'Sabe que zero na frente não faz número de dois algarismos?',
    ],
  },
}
