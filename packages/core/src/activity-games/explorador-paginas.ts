import { paginasDoAno } from './explorador-ano'
import type { FaiscaPagina } from './paginas'

/**
 * As páginas dos jogos do Explorador · Básico (canvas de 16/12/2026): a fala do Zappy na
 * abertura, as três rodadas (objeto, desenho, cartão) e a gaveta “Para o adulto”. Dados PÚBLICOS:
 * nada aqui diz a resposta de uma rodada. A chave é o número da parada (`explorador-basico.ts`).
 */
export const EXPLORADOR_BASICO_PAGINAS: Readonly<Record<number, FaiscaPagina>> = {
  1: {
    fala: 'Na loja, as figurinhas vão em envelopes de dez. Vamos arrumar?',
    rodadas: ['Dê um palpite e conte', 'Dê figurinhas até ficar igual', 'Cartão A–E'],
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
    rodadas: ['Complete o trem', 'O sapo volta de 5 em 5', 'Cartão A–E'],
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
    rodadas: ['Quantas balas Dedé tem?', 'Juntos têm 12', 'Cartão A–E'],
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
      'A criança pode desenhar comandos e caminhar seguindo as próprias setas.',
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
      'Crie votos fictícios e faça um gráfico no papel.',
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
    fala: 'Cada símbolo esconde um valor, sempre o mesmo. Descubra o código!',
    rodadas: ['A roleta das letras', 'O cofre das três pistas', 'Cartão A–E'],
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
    fala: 'Na fábrica, os biscoitos vão em bandejas e caixas iguais. Nenhum pode ficar de fora!',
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
    rodadas: ['Ontem, hoje e amanhã', 'Meia hora no relógio', 'Cartão A–E'],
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
      'Escolha duas cartas de 0 a 9 e forme o maior número.',
    ],
    observar: [
      'Põe a maior carta nas dezenas logo de primeira?',
      'Sabe que zero na frente não faz número de dois algarismos?',
    ],
  },
  ...paginasDoAno('basico'),
}

/**
 * As páginas dos jogos do Explorador · Intermediário (canvas “Matemática · Explorador ·
 * Intermediário — proposta interativa”): a fala do Zappy na abertura, as três rodadas (cada uma com
 * o seu passo a mais) e a gaveta “Para o adulto”. Dados PÚBLICOS: nada aqui diz a resposta.
 * A chave é o número da parada (`explorador-intermediario.ts`).
 */
export const EXPLORADOR_INTERMEDIARIO_PAGINAS: Readonly<Record<number, FaiscaPagina>> = {
  1: {
    fala: 'Na fábrica, dez envelopes fecham uma caixa de cem. Hoje tem duas trocas e um desafio do Dedé!',
    rodadas: ['Duas trocas', 'Confira o Dedé', 'Cartão A–E'],
    ajudar: [
      'Pergunte antes de escolher: “Dá para fechar mais um envelope? E mais uma caixa?”.',
      'Na rodada do Dedé, deixe a criança decidir sozinha se ele acertou; depois confiram juntos no quadro.',
      'No cartão, pergunte onde o zero vale menos.',
    ],
    observar: [
      'Fecha os envelopes antes da caixa?',
      'Concorda com o Dedé sem conferir no material?',
    ],
  },
  2: {
    fala: 'O trem entra no túnel e some! Dá para saber o que vem lá na frente sem ver?',
    rodadas: ['Até a bandeira', 'Confira o Dedé', 'Cartão A–E'],
    ajudar: [
      'Peça para a criança dizer o bloco que se repete, como uma música.',
      'Pergunte: “Quantos blocos inteiros cabem antes da bandeira? E o que sobra?”.',
      'Na reta, uma jogada é ir 10 e voltar 2: deixe a criança fazer as jogadas.',
    ],
    observar: [
      'Engata blocos inteiros ou vagão por vagão?',
      'Lembra do vagão que sobra depois do último bloco?',
    ],
  },
  3: {
    fala: 'De frente a construção parece uma coisa; de cima, outra. Vamos olhar dos dois lados?',
    rodadas: ['Dois jeitos', 'Confira a Debinha', 'Cartão A–E'],
    ajudar: [
      'Pergunte: “De frente, a torre de trás aparece?”.',
      'Na rodada da Debinha, separem as torres e contem uma de cada vez.',
      'Empilhem blocos de verdade e olhem de frente e de cima.',
    ],
    observar: [
      'Entende que a fileira de trás pode se esconder?',
      'Conta os cubos que não aparecem?',
    ],
  },
  4: {
    fala: 'Estas histórias têm dois passos. Primeiro um, depois o outro. Vamos desenhar?',
    rodadas: ['Quem está no meio?', 'Primeiro o Dedé', 'Cartão A–E'],
    ajudar: [
      'Peça para a criança dizer qual é o primeiro passo antes de mexer.',
      'Pergunte: “Essa resposta é a do meio do caminho ou a do fim?”.',
      'Desenhem as barras no papel e apontem cada parte.',
    ],
    observar: ['Resolve a primeira etapa e para?', 'Conta o Dedé ou a Debinha como “entre”?'],
  },
  5: {
    fala: 'Um real tem cem centavos, e um metro tem cem centímetros. Vamos pagar e medir?',
    rodadas: ['Pague 7 reais e 50', 'Confira o troco', 'Cartão A–E'],
    ajudar: [
      'Pergunte: “Onde a primeira fita termina? A segunda começa ali?”.',
      'No troco, contem subindo do preço até a nota, como na lojinha.',
      'No cartão, troquem os metros por centímetros antes de comparar.',
    ],
    observar: [
      'Troca 3 metros por 300 centímetros antes de comparar?',
      'Completa o troco passando pelo 40?',
    ],
  },
  6: {
    fala: 'O robô vira para a direita DELE. Hoje tem um programa para consertar e voltas que se repetem.',
    rodadas: ['Conserte o programa', 'Quantas vezes?', 'Cartão A–E'],
    ajudar: [
      'Peça para a criança seguir o robô com o dedo, um cartão de cada vez.',
      'Pergunte: “Uma repetição sobe quantos degraus?”.',
      'No cartão, contem as voltas inteiras de 4 em 4 antes do resto.',
    ],
    observar: [
      'Confunde a direita do robô com a sua?',
      'Tira as voltas inteiras (4, 8, 12) antes de contar o resto?',
    ],
  },
  7: {
    fala: 'Quantos jeitos existem? Hoje o desafio é achar todos, sem esquecer nem repetir.',
    rodadas: ['Todos os números', 'A árvore dos lanches', 'Cartão A–E'],
    ajudar: [
      'Sugira organizar: “Primeiro todos que começam com 1”.',
      'Na árvore, pergunte: “Cada pão vai com quantos recheios?”.',
      'Se a criança somar, desenhem a árvore juntos no papel.',
    ],
    observar: ['Organiza pela carta da frente?', 'Soma as escolhas em vez de combinar?'],
  },
  8: {
    fala: 'A escola fez uma pesquisa. Vamos arrumar os votos e descobrir o que eles contam?',
    rodadas: ['Turma e fruta', 'A planta do meio', 'Cartão A–E'],
    ajudar: [
      'Antes de comparar, pergunte: “Já somou as duas turmas?”.',
      'Na rodada das plantas, peça para pôr em ordem antes de achar a do meio.',
      'No cartão, pergunte o que falta para chegar ao total.',
    ],
    observar: ['Compara só uma turma?', 'Pega “a do meio” antes de pôr em ordem?'],
  },
  9: {
    fala: 'Uma fruta vale outras. Troque pela dica e a balança continua igual!',
    rodadas: ['Troque tudo', 'Tire dos dois lados', 'Cartão A–E'],
    ajudar: [
      'Pergunte: “Se você trocar o abacaxi pela dica, a balança muda?”.',
      'Na rodada 2, lembre: o que sai de um lado sai do outro também.',
      'No cartão, troquem tudo por cubos antes de contar.',
    ],
    observar: ['Tira de um lado só?', 'Faz a segunda troca (maçã por morangos)?'],
  },
  10: {
    fala: 'Quantos caminhos curtos levam até lá? Dá para contar sem desenhar todos!',
    rodadas: ['Todos os caminhos', 'Números nas esquinas', 'Cartão A–E'],
    ajudar: [
      'Sugira organizar os caminhos: primeiro os que sobem antes.',
      'Na rodada 2, pergunte: “Quantos chegam pela esquerda? E por baixo?”.',
      'Desenhem o quarteirão em papel quadriculado e escrevam os números.',
    ],
    observar: ['Organiza os caminhos ou desenha ao acaso?', 'Soma as duas esquinas que chegam?'],
  },
  11: {
    fala: 'Dobra, corta e abre: o furo se multiplica! E a Debinha contou os quadradinhos. Será?',
    rodadas: ['Dobra dupla', 'Confira a Debinha', 'Cartão A–E'],
    ajudar: [
      'Dobrem uma folha em quatro e furem juntos antes de jogar.',
      'Na rodada da Debinha, contem as fileiras de 8 antes de tirar o pedaço.',
      'Pergunte: “Quantas camadas o furo atravessa?”.',
    ],
    observar: [
      'Lembra que cada furo atravessa todas as camadas?',
      'Conta fileiras inteiras ou de 1 em 1?',
    ],
  },
  12: {
    fala: 'As figuras crescem sempre do mesmo jeito. Dá para saber como é uma lá na frente?',
    rodadas: ['Dez casinhas', 'Os dois trens', 'Cartão A–E'],
    ajudar: [
      'Olhem a tabela juntos: “De uma para a outra, chegam quantos?”.',
      'Nos trens, pergunte em que dia cada um vai estar.',
      'No cartão, a pergunta é o número da figura, não a quantidade.',
    ],
    observar: ['Usa a tabela ou constrói tudo?', 'Confunde o número da figura com a quantidade?'],
  },
  13: {
    fala: 'Ter certeza é pensar no azar. E se as outras saírem primeiro?',
    rodadas: ['Duas azuis', 'Espalhe nas caixas', 'Cartão A–E'],
    ajudar: [
      'Pergunte: “E se der muito azar, o que sai primeiro?”.',
      'Na rodada das caixas, peça para espalhar igual antes de pensar na próxima bola.',
      'Brinquem com meias no escuro.',
    ],
    observar: ['Confunde “pode vir” com “é certo”?', 'Espalha igual nas caixas?'],
  },
  14: {
    fala: 'Cada símbolo vale sempre o mesmo. E uma regra diz o que pode e o que não pode!',
    rodadas: ['Duas pistas', 'A regra da caixa', 'Cartão A–E'],
    ajudar: [
      'Pergunte: “As duas pistas acendem verde?”.',
      'A regra da caixa fala só dos triângulos.',
      'No cartão, descubram primeiro o triângulo.',
    ],
    observar: [
      'Testa as duas pistas ao mesmo tempo?',
      'Acha que todo listrado precisa ser triângulo?',
    ],
  },
  15: {
    fala: 'Primeiro juntar, depois repartir. Quantos cabem, quantos sobram?',
    rodadas: ['Pratos de 6', 'Sobram ou faltam?', 'Cartão A–E'],
    ajudar: [
      'Pergunte: “Quantos biscoitos há ao todo antes de repartir?”.',
      'No auditório, contem as fileiras de 8 em 8.',
      'No cartão, pergunte para onde vão os que sobram.',
    ],
    observar: ['Conta tudo antes de repartir?', 'Esquece a última van, a que não fica cheia?'],
  },
  16: {
    fala: 'Um quilo são mil gramas. Dá para fazer um quilo de muitos jeitos!',
    rodadas: ['Dois jeitos', 'Quanto cabe?', 'Cartão A–E'],
    ajudar: [
      'Pergunte: “Quantos pesos de 500 fazem um quilo?”.',
      'Na sacola, peça para completar primeiro até o 700.',
      'Leiam rótulos de verdade: 500 g, 1 kg, 250 mL.',
    ],
    observar: ['Sabe que 1 kg são 1000 g?', 'Completa até uma marca redonda antes de ir a 1000?'],
  },
  17: {
    fala: 'O mês acaba e vira outro. A hora cheia passa e o relógio segue. Vamos contar?',
    rodadas: ['Virar o mês', 'Passar da hora', 'Cartão A–E'],
    ajudar: [
      'Pergunte: “Abril tem quantos dias? E depois do 30?”.',
      'No relógio, primeiro cheguem à hora cheia.',
      'Usem o calendário e o relógio da casa.',
    ],
    observar: ['Faz conta de número comum com horas?', 'Para na hora cheia e esquece o resto?'],
  },
  18: {
    fala: 'O maior, o menor, o melhor: como saber que não existe outro?',
    rodadas: ['O maior par', 'Todos os retângulos', 'Cartão A–E'],
    ajudar: [
      'Depois de achar o maior, pergunte: “Ele é par?”.',
      'Nos retângulos, tentem as larguras 1, 2, 3… em ordem.',
      'No cartão, o menor número não começa com zero.',
    ],
    observar: ['Lembra da condição “par” depois de achar o maior?', 'Põe zero na frente do menor?'],
  },
  ...paginasDoAno('intermediario'),
}

/**
 * Explorador · Avançado (canvas “Matemática · Explorador · Avançado”): a ideia vale sempre. Cada
 * rodada marca o seu passo (prova, contraexemplo, vale sempre ou inventar) e várias pedem o porquê
 * em três cartões.
 */
export const EXPLORADOR_AVANCADO_PAGINAS: Readonly<Record<number, FaiscaPagina>> = {
  1: {
    fala: 'Com 0, 5 e 6, quantos números dá para formar? Hoje você vai provar que não falta nenhum!',
    rodadas: ['Prove que acabou', 'Vale sempre?', 'Cartão A–E'],
    ajudar: [
      'Com três cartas de baralho (uma delas o 0), formem juntos todos os números e arrumem pela carta da frente.',
      'Na hora do porquê, deixe a criança escolher sozinha; se errar, leiam a frase de novo e olhem o material juntos.',
      'A Dica ajuda sem dar a resposta; usar a Dica fica registrado como ajuda.',
    ],
    observar: [
      'Organiza pela carta da frente ou tenta ao acaso?',
      'Escolhe o porquê da árvore ou “tentei muito”?',
      'Faz as trocas em cascata sozinha?',
    ],
  },
  2: {
    fala: 'Invente o seu colar! Depois descubra a conta 20 sem montar até lá.',
    rodadas: ['Invente o seu', 'Preveja o longe', 'Cartão A–E'],
    ajudar: [
      'Façam um colar com feijões de duas cores e escondam um pedaço: qual é a conta 30?',
      'Na hora do porquê, deixe a criança escolher sozinha; se errar, leiam a frase de novo e olhem o material juntos.',
      'A Dica ajuda sem dar a resposta; usar a Dica fica registrado como ajuda.',
    ],
    observar: [
      'Inventa um bloco que se vê (cores diferentes)?',
      'Conta de 3 em 3 ou monta tudo?',
      'Prevê o 60 sem montar?',
    ],
  },
  3: {
    fala: 'Quantos cubos precisa para essa vista? O Dedé acha que sabe. Será?',
    rodadas: ['Está certo?', 'Invente o seu', 'Cartão A–E'],
    ajudar: [
      'Com blocos ou caixinhas: montem uma torre que, de frente, pareça 2 e 2 usando o menor número de peças.',
      'Na hora do porquê, deixe a criança escolher sozinha; se errar, leiam a frase de novo e olhem o material juntos.',
      'A Dica ajuda sem dar a resposta; usar a Dica fica registrado como ajuda.',
    ],
    observar: [
      'Aceita a frase do Dedé sem testar?',
      'Entende que uma torre esconde a casa vazia atrás?',
      'Tira os cubos que não aparecem?',
    ],
  },
  4: {
    fala: 'Na fila, quem é contado duas vezes? Depois você inventa um problema.',
    rodadas: ['Está certo?', 'Invente o seu', 'Cartão A–E'],
    ajudar: [
      'Em fila no corredor: “Você é a 3ª daqui e a 4ª de lá. Quantos somos?”. Depois a criança inventa uma pergunta para vocês.',
      'Na hora do porquê, deixe a criança escolher sozinha; se errar, leiam a frase de novo e olhem o material juntos.',
      'A Dica ajuda sem dar a resposta; usar a Dica fica registrado como ajuda.',
    ],
    observar: [
      'Soma as duas posições?',
      'Escolhe “contada duas vezes”?',
      'No problema inventado, ajusta o número até dar 8?',
    ],
  },
  5: {
    fala: 'Duas medidas diferentes da mesma mesa: alguém errou? Vamos medir!',
    rodadas: ['Está certo?', 'Invente o seu', 'Cartão A–E'],
    ajudar: [
      'Meçam a mesma mesa com palmos de cada pessoa da casa e comparem os números.',
      'Na hora do porquê, deixe a criança escolher sozinha; se errar, leiam a frase de novo e olhem o material juntos.',
      'A Dica ajuda sem dar a resposta; usar a Dica fica registrado como ajuda.',
    ],
    observar: [
      'Acha que número diferente é erro?',
      'Encosta as peças sem espaço?',
      'Testa as peças contando de 20 em 20?',
    ],
  },
  6: {
    fala: 'Girar e espelhar a bota: a ordem muda o resultado? Descubra!',
    rodadas: ['Está certo?', 'Preveja o longe', 'Cartão A–E'],
    ajudar: [
      'Com um sapato de verdade e um espelho: girem e espelhem em ordens diferentes e comparem.',
      'Na hora do porquê, deixe a criança escolher sozinha; se errar, leiam a frase de novo e olhem o material juntos.',
      'A Dica ajuda sem dar a resposta; usar a Dica fica registrado como ajuda.',
    ],
    observar: [
      'Faz os dois caminhos antes de decidir?',
      'Entende que um caso basta?',
      'Usa o ciclo de 4 para o 100?',
    ],
  },
  7: {
    fala: 'Códigos de duas letras sem repetir: como saber que não falta nenhum?',
    rodadas: ['Prove que acabou', 'Preveja o longe', 'Cartão A–E'],
    ajudar: [
      'A criança pode inventar códigos de duas letras com as iniciais de três personagens. Quantas dá para fazer sem repetir letra?',
      'Na hora do porquê, deixe a criança escolher sozinha; se errar, leiam a frase de novo e olhem o material juntos.',
      'A Dica ajuda sem dar a resposta; usar a Dica fica registrado como ajuda.',
    ],
    observar: [
      'Organiza pela primeira letra?',
      'Diz “4 vezes 4” esquecendo que não repete?',
      'Vê que sem ordem é a metade?',
    ],
  },
  8: {
    fala: 'Nivelar as torres ou pegar a do meio? Uma planta enorme vai aparecer!',
    rodadas: ['Nivele as plantas', 'O meio no termômetro', 'Cartão A–E'],
    ajudar: [
      'Com pilhas de moedas de alturas diferentes: deixem todas iguais (nivelar) e depois achem a do meio.',
      'Na hora do porquê, deixe a criança escolher sozinha; se errar, leiam a frase de novo e olhem o material juntos.',
      'A Dica ajuda sem dar a resposta; usar a Dica fica registrado como ajuda.',
    ],
    observar: [
      'Nivela passando um cubo de cada vez?',
      'Confunde a nivelada com a do meio?',
      'No termômetro, conta os graus dos dois lados até o meio?',
    ],
  },
  9: {
    fala: 'Um pote tem o triplo do outro. Passar 5 sempre deixa iguais?',
    rodadas: ['Vale sempre?', 'Preveja o longe', 'Cartão A–E'],
    ajudar: [
      'Dois potes de botões, um com o triplo do outro: passem alguns e vejam quando ficam iguais.',
      'Na hora do porquê, deixe a criança escolher sozinha; se errar, leiam a frase de novo e olhem o material juntos.',
      'A Dica ajuda sem dar a resposta; usar a Dica fica registrado como ajuda.',
    ],
    observar: [
      'Testa um caso antes de aceitar a frase?',
      'Vê que a barra vale o que passou?',
      'Usa a regra para o 6?',
    ],
  },
  10: {
    fala: 'Quantos caminhos passam pela praça? Combine os jeitos de chegar e de sair.',
    rodadas: ['Prove que acabou', 'Preveja o longe', 'Cartão A–E'],
    ajudar: [
      'No mapa do bairro, contem os jeitos de ir à padaria passando pela praça.',
      'Na hora do porquê, deixe a criança escolher sozinha; se errar, leiam a frase de novo e olhem o material juntos.',
      'A Dica ajuda sem dar a resposta; usar a Dica fica registrado como ajuda.',
    ],
    observar: [
      'Soma as chegadas e as saídas em vez de combinar?',
      'Preenche as esquinas na ordem?',
      'Tira os que passam do total?',
    ],
  },
  11: {
    fala: 'Dá para cortar o retângulo ao meio de muitos jeitos. As metades têm o mesmo tamanho?',
    rodadas: ['Prove que acabou', 'Uma em cima da outra', 'Cartão A–E'],
    ajudar: [
      'Na rodada 2, pergunte: “A parte que sobrou de um lado cabe na parte que falta do outro?”.',
      'Na hora do porquê, deixe a criança escolher sozinha; se errar, leiam a frase de novo e olhem o material juntos.',
      'A Dica ajuda sem dar a resposta; usar a Dica fica registrado como ajuda.',
    ],
    observar: [
      'Conta só quadradinhos inteiros?',
      'Encaixa as duas metades?',
      'Acha que mudar a forma muda o tamanho?',
    ],
  },
  12: {
    fala: 'O sino toca 7 vezes: quanto tempo passa? Conte os espaços!',
    rodadas: ['Está certo?', 'Preveja o longe', 'Cartão A–E'],
    ajudar: [
      'Batam palmas: 5 palmas têm quantos espacinhos? E 10? Contem juntos.',
      'Na hora do porquê, deixe a criança escolher sozinha; se errar, leiam a frase de novo e olhem o material juntos.',
      'A Dica ajuda sem dar a resposta; usar a Dica fica registrado como ajuda.',
    ],
    observar: ['Conta toques ou espaços?', 'Usa a tabela para o 100?', 'Multiplica direto?'],
  },
  13: {
    fala: 'Quantas bolinhas garantem 3 numa caixa? Hoje você faz o papel do Azar!',
    rodadas: ['Vale sempre?', 'Preveja o longe', 'Cartão A–E'],
    ajudar: [
      'Com meias de cores ou tampinhas em potes: quantas pôr para garantir 3 no mesmo pote?',
      'Na hora do porquê, deixe a criança escolher sozinha; se errar, leiam a frase de novo e olhem o material juntos.',
      'A Dica ajuda sem dar a resposta; usar a Dica fica registrado como ajuda.',
    ],
    observar: [
      'Faz o papel do Azar espalhando?',
      'Entende que uma a menos não garante?',
      'Generaliza “pior caso mais um”?',
    ],
  },
  14: {
    fala: 'Patas, cartões e números ímpares: prove que só uma resposta serve.',
    rodadas: ['Prove que acabou', 'Vale sempre?', 'Cartão A–E'],
    ajudar: [
      'Desenhe três pessoas, uma sem óculos. Isso basta para refutar a frase “todas usam óculos”?',
      'Na hora do porquê, deixe a criança escolher sozinha; se errar, leiam a frase de novo e olhem o material juntos.',
      'A Dica ajuda sem dar a resposta; usar a Dica fica registrado como ajuda.',
    ],
    observar: [
      'Testa ao acaso ou de um em um?',
      'Procura entre os círculos?',
      'Acha que precisa que todos sejam lisos?',
    ],
  },
  15: {
    fala: 'Pode sobrar 3 balas repartindo de 3 em 3? Descubra qual resto pode.',
    rodadas: ['Está certo?', 'Prove que acabou', 'Cartão A–E'],
    ajudar: [
      'Repartam balas em saquinhos de 4 e vejam quais sobras aparecem. Sobrar 4 pode?',
      'Na hora do porquê, deixe a criança escolher sozinha; se errar, leiam a frase de novo e olhem o material juntos.',
      'A Dica ajuda sem dar a resposta; usar a Dica fica registrado como ajuda.',
    ],
    observar: [
      'Aceita o resto igual ao grupo?',
      'Muda o total de um em um?',
      'Explica por que o 5 vira grupo?',
    ],
  },
  16: {
    fala: 'Medida grande, número pequeno: qual jarra é maior de verdade?',
    rodadas: ['Preveja o longe', 'Está certo?', 'Cartão A–E'],
    ajudar: [
      'Encham uma garrafa com copinhos e depois com canecas. Qual número é maior? Por quê?',
      'Na hora do porquê, deixe a criança escolher sozinha; se errar, leiam a frase de novo e olhem o material juntos.',
      'A Dica ajuda sem dar a resposta; usar a Dica fica registrado como ajuda.',
    ],
    observar: [
      'Acha que 8 medidas é mais que 5 medidas sem olhar o tamanho?',
      'Usa a troca para o 10?',
    ],
  },
  17: {
    fala: 'De 28 de abril a 3 de maio: quantos dias? Conte os pulos!',
    rodadas: ['Está certo?', 'Preveja o longe', 'Cartão A–E'],
    ajudar: [
      'No calendário da cozinha: “Faltam quantos dias para o aniversário?”. Contem os pulos juntos.',
      'Na hora do porquê, deixe a criança escolher sozinha; se errar, leiam a frase de novo e olhem o material juntos.',
      'A Dica ajuda sem dar a resposta; usar a Dica fica registrado como ajuda.',
    ],
    observar: [
      'Conta as datas ou os pulos?',
      'Lembra que abril tem 30?',
      'Para no fim do mês antes de seguir?',
    ],
  },
  18: {
    fala: 'Qual retângulo tem o menor contorno? Prove que não tem outro menor.',
    rodadas: ['Prove que acabou', 'Vale sempre?', 'Cartão A–E'],
    ajudar: [
      'Com 12 tampinhas ou quadrados de papel, montem todos os retângulos e contem os contornos com palitos.',
      'Na hora do porquê, deixe a criança escolher sozinha; se errar, leiam a frase de novo e olhem o material juntos.',
      'A Dica ajuda sem dar a resposta; usar a Dica fica registrado como ajuda.',
    ],
    observar: [
      'Para no primeiro que acha?',
      'Testa larguras em ordem?',
      'Acredita que tirar sempre diminui?',
    ],
  },
  ...paginasDoAno('avancado'),
}
