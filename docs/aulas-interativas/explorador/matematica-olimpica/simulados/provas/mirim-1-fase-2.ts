import type { ProvaDoExplorador } from './tipos'

/**
 * Mirim 1 · 2ª fase do Explorador (versão 2): 15 questões autorais nos temas que a 1ª fase deixou
 * de fora, um degrau acima nos outros (canvas do simulado), em 3 trechos de 5. A certa aparece
 * três vezes em cada letra.
 */
export const MIRIM_1_FASE_2: ProvaDoExplorador = {
  arquivo: 'mirim-1-fase-2',
  titulo: 'Mirim 1 · 2ª fase',
  pausas: [5, 10],
  questoes: [
    {
      tema: 'Maior número com cartas e zero',
      aula: 18,
      enunciado:
        'Com as três cartas 4, 0 e 7, usando todas, qual é o maior número que dá para formar?',
      figura: {
        desenho: 'cartas-numero',
        titulo: 'As três cartas',
        descricao:
          'Três cartas com os números 4, 0 e 7. Embaixo, três casas vazias com ponto de interrogação para o maior número.',
        valores: { cartas: [4, 0, 7], casas: 3 },
      },
      alternativas: ['704', '740', '470', '407', '74'],
      certa: 1,
      porques: {
        0: 'Pôs o zero no meio. O 4 vale mais nas dezenas.',
        2: 'Começou pelo 4. A maior carta, o 7, vai na frente.',
        3: 'Leu as cartas na ordem em que estão.',
        4: 'Deixou o zero de fora. São as três cartas.',
      },
      comoPensar:
        'A maior carta vai na frente: 7 centenas. Depois vem o 4 e, por último, o zero: 740.',
    },
    {
      tema: 'Posição longe num padrão',
      aula: 2,
      enunciado: 'As contas se repetem: estrela, lua, sol, coração. Qual é a conta número 18?',
      figura: {
        desenho: 'colar',
        titulo: 'O colar',
        descricao:
          'Seis contas numeradas de 1 a 6: estrela, lua, sol, coração, estrela, lua. Depois, reticências e a pergunta: conta número 18.',
        valores: { ordem: ['estrela', 'lua', 'sol', 'coracao'], mostra: 6, pergunta: 18 },
      },
      alternativas: [
        { texto: 'estrela', forma: 'estrela' },
        { texto: 'sol', forma: 'sol' },
        { texto: 'coração', forma: 'coracao' },
        { texto: 'lua', forma: 'lua' },
        { texto: 'nuvem', forma: 'nuvem' },
      ],
      certa: 3,
      porques: {
        0: 'A 17ª é estrela. A 18ª vem logo depois.',
        1: 'O sol é a 19ª: passou uma.',
        2: 'O coração fecha o bloco: 4, 8, 12, 16, 20.',
        4: 'Nuvem não está no colar.',
      },
      comoPensar: 'De 4 em 4: as contas 4, 8, 12 e 16 são corações. A 17ª é estrela e a 18ª é lua.',
    },
    {
      tema: 'Menos cubos para uma vista',
      aula: 3,
      enunciado:
        'Estas são a vista de frente e a vista de lado de uma construção de cubos. Qual é o menor número de cubos que ela pode ter?',
      figura: {
        desenho: 'vistas-frente-lado',
        titulo: 'As vistas de frente e de lado',
        descricao:
          'Duas vistas de uma construção de cubos. De frente: uma coluna de 2 cubos e, ao lado, uma de 1 cubo. De lado: também uma coluna de 2 cubos e uma de 1.',
        valores: { frente: [2, 1], lado: [2, 1] },
      },
      alternativas: ['3', '6', '5', '2', '4'],
      certa: 0,
      porques: {
        1: 'Somou os quadrados das duas vistas. A mesma torre aparece nas duas.',
        2: 'Com 5 dá certo, mas dá com menos.',
        3: 'Com uma torre só, a vista de frente teria uma coluna só.',
        4: 'Com 4 dá certo, mas dá com menos.',
      },
      comoPensar:
        'Uma torre de 2 cubos no canto aparece nas duas vistas. Uma torre de 1 na outra ponta completa as duas. São 3 cubos.',
    },
    {
      tema: 'Fila com duas pistas',
      aula: 4,
      enunciado:
        'Na fila, a Ana é a 3ª da frente e a Bia é a 4ª de trás. Entre as duas há 2 crianças. Quantas crianças há na fila?',
      figura: {
        desenho: 'fila-duas-pistas',
        titulo: 'A fila',
        descricao:
          'Uma fila com a primeira criança, reticências, a Ana, duas crianças, a Bia, reticências e a última criança. A Ana é a 3ª da frente e a Bia é a 4ª de trás.',
        valores: { nomeA: 'Ana', nomeB: 'Bia', frente: 3, entre: 2, tras: 4 },
      },
      alternativas: ['7', '8', '10', '11', '9'],
      certa: 4,
      porques: {
        0: 'Somou 3 e 4 e esqueceu as 2 crianças do meio.',
        1: 'Faltou uma. Conte: 2, a Ana, 2, a Bia e mais 3.',
        2: 'Contou uma das meninas duas vezes.',
        3: 'Contou a Ana e a Bia duas vezes.',
      },
      comoPensar:
        'Antes da Ana há 2 crianças. Depois vêm a Ana, 2 crianças, a Bia e mais 3 atrás dela: 2 + 1 + 2 + 1 + 3 = 9.',
    },
    {
      tema: 'Troco completando até a nota',
      aula: 5,
      enunciado:
        'A Lia comprou um lanche de 37 reais e pagou com uma nota de 50 reais. Quanto ela recebeu de troco?',
      figura: {
        desenho: 'troco-nota',
        titulo: 'O preço e a nota',
        descricao:
          'Uma etiqueta de preço com 37 reais e uma nota de 50 reais. Embaixo, a pergunta: troco.',
        valores: { preco: 37, nota: 50 },
      },
      alternativas: ['3', '10', '13', '27', '87'],
      certa: 2,
      porques: {
        0: 'Só completou até 40. Ainda faltam 10 até 50.',
        1: 'Só contou do 40 ao 50. Faltou do 37 ao 40.',
        3: 'Tirou 0 de 7 em vez de completar. Do 37 ao 50 são 13.',
        4: 'Somou o preço e a nota. Troco é o que falta do 37 até o 50.',
      },
      comoPensar:
        'Complete até a nota: do 37 ao 40 são 3, do 40 ao 50 são 10. O troco é 3 + 10 = 13 reais.',
    },
    {
      tema: 'O robô na malha',
      aula: 6,
      enunciado:
        'O robô olha para baixo. Ele anda 2 casas, vira à direita dele e anda mais 2 casas. Em que figura ele para?',
      figura: {
        desenho: 'robo-malha',
        titulo: 'O robô na malha',
        descricao:
          'Uma malha de 5 colunas e 3 linhas. O robô está na linha de cima, na coluna do meio, olhando para baixo. Na linha de baixo há, da esquerda para a direita: estrela, nuvem, sol e, na última coluna, lua. Na linha do meio, um coração na segunda coluna. Ao lado, as ordens: anda 2, vira à direita, anda 2.',
        valores: {
          colunas: 5,
          linhas: 3,
          robo: [2, 0],
          olha: 'baixo',
          formas: ['estrela', 'lua', 'sol', 'coracao', 'nuvem'],
          casas: [
            [0, 2],
            [4, 2],
            [2, 2],
            [1, 1],
            [1, 2],
          ],
          comandos: ['anda 2', 'vira à direita', 'anda 2'],
        },
      },
      alternativas: [
        { texto: 'estrela', forma: 'estrela' },
        { texto: 'lua', forma: 'lua' },
        { texto: 'sol', forma: 'sol' },
        { texto: 'coração', forma: 'coracao' },
        { texto: 'nuvem', forma: 'nuvem' },
      ],
      certa: 0,
      porques: {
        1: 'Virou para a direita de quem olha a tela. Olhando para baixo, a direita do robô é o outro lado.',
        2: 'Parou na esquina da virada. Faltou andar mais 2.',
        3: 'Contou a casa onde o robô estava como um passo.',
        4: 'Depois de virar, andou só 1 casa. Eram 2.',
      },
      comoPensar:
        'Olhando para baixo, a direita do robô fica do lado esquerdo da tela. Ele desce 2 casas, vira para esse lado e anda 2: para na estrela.',
    },
    {
      tema: 'Árvore de escolhas',
      aula: 7,
      enunciado:
        'A Bia monta o lanche com um suco, um pão e uma fruta. Há 2 sucos, 3 pães e 2 frutas. Quantos lanches diferentes ela pode montar?',
      figura: {
        desenho: 'arvore-escolhas',
        titulo: 'A árvore do lanche',
        descricao:
          'O começo de uma árvore de escolhas: 2 sucos; o suco 1 se abre em 3 pães; o pão 1 se abre em 2 frutas. Os outros galhos ficam com reticências.',
        valores: {
          niveis: [2, 3, 2],
          nomes: ['suco', 'pão', 'fruta'],
          rotulos: ['2 sucos', '3 pães', '2 frutas'],
        },
      },
      alternativas: ['7', '6', '4', '12', '3'],
      certa: 3,
      porques: {
        0: 'Somou 2, 3 e 2. Cada escolha se junta com todas as outras.',
        1: 'Esqueceu a fruta: são 6 lanches sem ela.',
        2: 'Esqueceu o pão: 2 sucos com 2 frutas dão 4.',
        4: '3 são só os pães.',
      },
      comoPensar:
        'Cada suco vai com 3 pães: 6 jeitos. Cada um desses vai com 2 frutas: 6 + 6 = 12 lanches.',
    },
    {
      tema: 'Tabela de duas entradas',
      aula: 8,
      enunciado:
        'A tabela mostra os votos da turma. Quantas crianças a mais escolheram cachorro do que gato?',
      figura: {
        desenho: 'tabela-dupla',
        titulo: 'A tabela dos votos',
        descricao:
          'Uma tabela com os votos da turma. Meninos: gato 4, cachorro 6, peixe 2. Meninas: gato 5, cachorro 7, peixe 3.',
        valores: {
          colunas: ['gato', 'cachorro', 'peixe'],
          linhas: ['meninos', 'meninas'],
          numeros: [
            [4, 6, 2],
            [5, 7, 3],
          ],
        },
      },
      alternativas: ['2', '4', '9', '13', '22'],
      certa: 1,
      porques: {
        0: 'Olhou só uma linha da tabela. Some meninos e meninas.',
        2: '9 são os votos do gato.',
        3: '13 são os votos do cachorro.',
        4: 'Somou gato e cachorro. A pergunta é quantos a mais.',
      },
      comoPensar: 'Cachorro: 6 + 7 = 13. Gato: 4 + 5 = 9. Do 9 até o 13 são 4 a mais.',
    },
    {
      tema: 'Balança com troca',
      aula: 9,
      enunciado:
        'Uma estrela pesa o mesmo que 3 bolas. Uma bola pesa o mesmo que 2 corações. Quantos corações pesam o mesmo que uma estrela?',
      figura: {
        desenho: 'balancas-troca',
        titulo: 'As duas balanças',
        descricao:
          'Duas balanças em equilíbrio. Na primeira, uma estrela de um lado e 3 bolas do outro. Na segunda, uma bola de um lado e 2 corações do outro.',
        valores: {
          esquerda: ['estrela', 'bola'],
          direita: ['bola', 'coracao'],
          quantos: [
            [1, 3],
            [1, 2],
          ],
        },
      },
      alternativas: ['3', '5', '2', '4', '6'],
      certa: 4,
      porques: {
        0: '3 bolas pesam uma estrela. A pergunta é em corações.',
        1: 'Somou 3 e 2. Cada bola vale 2 corações.',
        2: '2 corações pesam uma bola, não a estrela.',
        3: 'Trocou só duas bolas. São 3.',
      },
      comoPensar: 'Troque cada bola por 2 corações: as 3 bolas viram 2 + 2 + 2 = 6 corações.',
    },
    {
      tema: 'Caminhos que evitam um ponto',
      aula: 10,
      enunciado:
        'Da casa até a escola, andando só para a direita ou para cima, quantos caminhos não passam pela esquina fechada?',
      figura: {
        desenho: 'caminhos',
        titulo: 'A malha das ruas',
        descricao:
          'Uma malha de ruas com 3 quadras para a direita e 2 para cima. A casa fica embaixo, à esquerda, e a escola em cima, à direita. A esquina uma quadra à direita e uma para cima da casa está fechada.',
        valores: { colunas: 3, linhas: 2, bloqueio: [1, 1] },
      },
      alternativas: ['10', '6', '4', '5', '3'],
      certa: 2,
      porques: {
        0: 'Contou também os caminhos que passam pela esquina fechada.',
        1: '6 são os que passam pela esquina fechada.',
        3: 'Contou um a mais. Conte pelas esquinas.',
        4: 'Faltou um. Conte pelas esquinas.',
      },
      comoPensar:
        'Conte pelas esquinas: cada uma soma a de baixo com a da esquerda, e a fechada fica com 0. A escola fica com 4.',
    },
    {
      tema: 'Dobrar e furar o papel',
      aula: 11,
      enunciado:
        'Uma folha é dobrada ao meio e depois ao meio de novo. Com ela dobrada, fazemos 1 furo. Quantos furos aparecem quando abrimos a folha?',
      figura: {
        desenho: 'papel-dobrado',
        titulo: 'Dobrar e furar',
        descricao:
          'Uma folha quadrada, dobrada ao meio e depois ao meio de novo. Na folha dobrada, 1 furo. Depois, a seta de abrir e um ponto de interrogação.',
        valores: { dobras: 2, furos: 1 },
      },
      alternativas: ['2', '4', '1', '8', '3'],
      certa: 1,
      porques: {
        0: 'Desfez uma dobra só. A folha tem 2 dobras.',
        2: '1 é o furo na folha dobrada. Abra as dobras.',
        3: 'Dobrou uma vez a mais: 2 dobras fazem 4 camadas.',
        4: 'Somou. Cada dobra dobra o número de furos.',
      },
      comoPensar:
        'Duas dobras deixam 4 camadas de papel. O furo atravessa as 4: ao abrir, aparecem 4 furos.',
    },
    {
      tema: 'Figura que cresce',
      aula: 12,
      enunciado:
        'Com palitos, a figura cresce assim: 1 triângulo, depois 2, depois 3, sempre lado a lado. Quantos palitos tem a figura com 6 triângulos?',
      figura: {
        desenho: 'palitos-triangulos',
        titulo: 'Triângulos de palito',
        descricao:
          'Três figuras de palitos: 1 triângulo, 2 triângulos lado a lado e 3 triângulos lado a lado. Depois, reticências e a pergunta: 6 triângulos, quantos palitos?',
        valores: { mostra: 3, pergunta: 6 },
      },
      alternativas: ['18', '12', '11', '15', '13'],
      certa: 4,
      porques: {
        0: 'Contou 3 palitos por triângulo. Os vizinhos dividem um palito.',
        1: 'Faltou o primeiro palito: são 2 por triângulo e mais 1.',
        2: '11 é a figura com 5 triângulos.',
        3: '15 é a figura com 7 triângulos.',
      },
      comoPensar:
        '3, 5, 7: cada triângulo novo pede só 2 palitos. Continue: 9, 11, 13. Com 6 triângulos, 13 palitos.',
    },
    {
      tema: 'Pior caso com duas cores',
      aula: 13,
      enunciado:
        'Na gaveta há 3 meias vermelhas e 6 azuis. Sem olhar, quantas você precisa tirar para ter certeza de pegar 2 vermelhas?',
      figura: {
        desenho: 'meias',
        titulo: 'A gaveta de meias',
        descricao: 'Uma gaveta com 3 meias vermelhas e 6 meias azuis misturadas.',
        valores: {
          cores: [
            'azul',
            'vermelha',
            'azul',
            'azul',
            'azul',
            'vermelha',
            'azul',
            'vermelha',
            'azul',
          ],
          quantas: 9,
          legenda: '3 vermelhas e 6 azuis',
        },
      },
      alternativas: ['2', '3', '9', '8', '7'],
      certa: 3,
      porques: {
        0: 'Com 2, podem sair duas azuis.',
        1: 'Com 3, garante duas da mesma cor, não duas vermelhas.',
        2: 'Com 9 dá certo, mas dá com menos.',
        4: 'Com 7, podem sair as 6 azuis e só 1 vermelha.',
      },
      comoPensar:
        'No pior caso, saem as 6 azuis primeiro. Depois só há vermelhas: mais 2. 6 + 2 = 8.',
    },
    {
      tema: 'Código com pistas',
      aula: 14,
      enunciado:
        'Cada figura vale um número. Estrela mais estrela dá 10. Estrela mais lua dá 8. Lua mais sol dá 9. Quanto vale o sol?',
      figura: {
        desenho: 'codigo-pistas',
        titulo: 'As pistas do código',
        descricao:
          'Três pistas: estrela mais estrela é igual a 10; estrela mais lua é igual a 8; lua mais sol é igual a 9. Ao lado, a pergunta: sol é igual a quanto?',
        valores: {
          pistas: ['estrela', 'estrela', 'estrela', 'lua', 'lua', 'sol'],
          totais: [10, 8, 9],
          pergunta: 'sol',
        },
      },
      alternativas: ['6', '3', '5', '4', '9'],
      certa: 0,
      porques: {
        1: '3 é a lua.',
        2: '5 é a estrela.',
        3: 'Usou a estrela no lugar da lua: 5 + 4 = 9.',
        4: '9 é o total da última pista.',
      },
      comoPensar:
        'Estrela mais estrela dá 10: a estrela vale 5. A lua vale 3, porque 5 + 3 = 8. E o sol vale 6, porque 3 + 6 = 9.',
    },
    {
      tema: 'Horas que atravessam o relógio',
      aula: 17,
      enunciado: 'A aula de natação começa às 9h45 e dura 40 minutos. A que horas ela termina?',
      figura: {
        desenho: 'relogio-duracao',
        titulo: 'O relógio',
        descricao:
          'Um relógio de ponteiros marcando 9h45, com a legenda "começa às 9h45". Ao lado, "dura 40 minutos" e a pergunta: termina quando?',
        valores: { hora: 9, minuto: 45, dura: 40 },
      },
      alternativas: ['9h85', '10h45', '10h25', '9h25', '10h15'],
      certa: 2,
      porques: {
        0: 'Somou os minutos sem virar a hora: 60 minutos são 1 hora.',
        1: 'Somou 1 hora inteira. São só 40 minutos.',
        3: 'Passou das 10 e esqueceu de mudar a hora.',
        4: 'Das 9h45 às 10h são 15 minutos. Ainda faltam 25.',
      },
      comoPensar: 'Das 9h45 até as 10h são 15 minutos. Dos 40, ainda faltam 25: termina às 10h25.',
    },
  ],
}
