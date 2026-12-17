import type { ProvaDoExplorador } from './tipos'

/**
 * Mirim 1 · 1ª fase do Explorador (versão 2): as 15 questões autorais do canvas do simulado,
 * uma por tema do curso, do mais fácil ao mais difícil, em 3 trechos de 5. A certa aparece três
 * vezes em cada letra.
 */
export const MIRIM_1_FASE_1: ProvaDoExplorador = {
  arquivo: 'mirim-1-fase-1',
  titulo: 'Mirim 1 · 1ª fase',
  pausas: [5, 10],
  questoes: [
    {
      tema: 'Centenas e o valor de cada casa',
      aula: 1,
      enunciado: 'Um número tem 5 centenas, 4 dezenas e 2 unidades. Qual é esse número?',
      figura: {
        desenho: 'centenas',
        titulo: 'Quadrados, barras e pontos',
        descricao: 'Cinco quadrados de 100, quatro barras de 10 e dois pontos de 1.',
        valores: { centenas: 5, dezenas: 4, unidades: 2 },
      },
      alternativas: ['542', '524', '452', '11', '5042'],
      certa: 0,
      porques: {
        1: 'Trocou dezenas e unidades: as 4 dezenas valem 40.',
        2: 'Trocou centenas e dezenas: são 5 centenas, 500.',
        3: 'Somou os algarismos. Cada um vale conforme a casa.',
        4: 'Tem um zero a mais: 500 + 40 + 2 dá 542.',
      },
      comoPensar: 'Cinco quadrados de 100, quatro barras de 10 e dois pontos: 500 + 40 + 2 = 542.',
    },
    {
      tema: 'O número que falta',
      aula: 15,
      enunciado: 'Que número falta? 5 mais o número escondido dá 9.',
      figura: {
        desenho: 'escondido',
        titulo: 'A conta com um número escondido',
        descricao: '5 mais um quadrado com ponto de interrogação é igual a 9.',
        valores: { a: 5, total: 9 },
      },
      alternativas: ['14', '9', '4', '3', '5'],
      certa: 2,
      porques: {
        0: 'Somou 5 e 9. A pergunta é quanto falta do 5 até o 9.',
        1: '9 é o total, não o que falta.',
        3: 'Conte de novo: 6, 7, 8, 9. São 4.',
        4: '5 + 5 = 10, passa do 9.',
      },
      comoPensar: 'Do 5 até o 9: 6, 7, 8, 9. Faltam 4.',
    },
    {
      tema: 'O colar que se repete',
      aula: 2,
      enunciado: 'As contas se repetem: estrela, lua, sol. Qual é a conta número 11?',
      figura: {
        desenho: 'colar',
        titulo: 'O colar',
        descricao:
          'Seis contas numeradas de 1 a 6: estrela, lua, sol, estrela, lua, sol. Depois, reticências e a pergunta: conta número 11.',
        valores: { ordem: ['estrela', 'lua', 'sol'], mostra: 6, pergunta: 11 },
      },
      alternativas: [
        { texto: 'estrela', forma: 'estrela' },
        { texto: 'lua', forma: 'lua' },
        { texto: 'sol', forma: 'sol' },
        { texto: 'nuvem', forma: 'nuvem' },
        { texto: 'coração', forma: 'coracao' },
      ],
      certa: 1,
      porques: {
        0: 'A 10ª é estrela. A 11ª vem logo depois.',
        2: 'O sol fecha o bloco: 3, 6, 9, 12.',
        3: 'Nuvem não está no colar.',
        4: 'Coração não está no colar.',
      },
      comoPensar: 'De 3 em 3: as contas 3, 6 e 9 são sóis. A 10ª é estrela e a 11ª é lua.',
    },
    {
      tema: 'Medir com a régua',
      aula: 5,
      enunciado: 'O lápis está em cima da régua. Quantos centímetros ele mede?',
      figura: {
        desenho: 'regua',
        titulo: 'O lápis na régua',
        descricao:
          'Um lápis em cima de uma régua de 0 a 14 centímetros. A ponta de trás está no 3 e a ponta da frente está no 11.',
        valores: { inicio: 3, fim: 11, ate: 14 },
      },
      alternativas: ['11', '3', '14', '7', '8'],
      certa: 4,
      porques: {
        0: '11 é onde o lápis termina. Ele começa no 3.',
        1: '3 é onde o lápis começa.',
        2: 'Somou 3 e 11. Conte os espaços do 3 ao 11.',
        3: 'Faltou um espaço: do 3 ao 11 são 8.',
      },
      comoPensar: 'O lápis começa no 3 e termina no 11. Do 3 ao 11 são 8 espaços: 8 centímetros.',
    },
    {
      tema: 'Ler o gráfico de desenhos',
      aula: 8,
      enunciado: 'Cada desenho vale 2 votos. Quantos votos a banana teve a mais que a maçã?',
      figura: {
        desenho: 'pictograma',
        titulo: 'O gráfico de desenhos',
        descricao: 'Cada desenho vale 2 votos. A maçã tem 3 desenhos e a banana tem 5.',
        valores: {
          vale: 2,
          linhas: ['maçã', 'banana'],
          quantos: [3, 5],
          frutas: ['maca', 'banana'],
        },
      },
      alternativas: ['2', '4', '8', '10', '6'],
      certa: 1,
      porques: {
        0: '2 é a diferença de desenhos. Cada desenho vale 2 votos.',
        2: 'Somou os desenhos. A pergunta é quantos a mais.',
        3: '10 são os votos da banana.',
        4: '6 são os votos da maçã.',
      },
      comoPensar: 'A banana tem 2 desenhos a mais. Cada desenho vale 2 votos: 4 votos a mais.',
    },
    {
      tema: 'Cubos pela vista de cima',
      aula: 3,
      enunciado:
        'Na vista de cima, cada número diz quantos cubos há na torre. Quantos cubos tem a construção?',
      figura: {
        desenho: 'vistas',
        titulo: 'A vista de cima',
        descricao:
          'Seis torres vistas de cima, em duas fileiras. Na fileira de trás: 2, 1 e 3 cubos. Na da frente: 1, 1 e 2 cubos.',
        valores: {
          torres: [
            [2, 1, 3],
            [1, 1, 2],
          ],
        },
      },
      alternativas: ['6', '3', '12', '10', '9'],
      certa: 3,
      porques: {
        0: '6 são as torres. Some os cubos de cada uma.',
        1: '3 é a torre mais alta.',
        2: 'Conte de novo: 2 + 1 + 3 + 1 + 1 + 2.',
        4: 'Faltou uma torre de 1.',
      },
      comoPensar: 'Some as torres: 2 + 1 + 3 + 1 + 1 + 2 = 10 cubos.',
    },
    {
      tema: 'Girar um quarto de volta',
      aula: 6,
      enunciado:
        'A seta aponta para cima. A cada passo, ela gira um quarto de volta para a direita. Para onde ela aponta depois de 6 passos?',
      figura: {
        desenho: 'seta-gira',
        titulo: 'A seta que gira',
        descricao:
          'Uma seta apontando para cima e um desenho de um quarto de volta para a direita.',
        valores: { comeca: 'cima' },
      },
      alternativas: [
        { texto: 'para cima', seta: 'cima' },
        { texto: 'para a direita', seta: 'direita' },
        { texto: 'para baixo', seta: 'baixo' },
        { texto: 'para a esquerda', seta: 'esquerda' },
        { texto: 'torta, na diagonal', seta: 'diagonal' },
      ],
      certa: 2,
      porques: {
        0: 'Com 4 ou 8 passos ela volta para cima. São 6.',
        1: 'Essa é com 1 ou 5 passos.',
        3: 'Essa é com 3 ou 7 passos.',
        4: 'Um quarto de volta nunca deixa a seta torta.',
      },
      comoPensar: '4 passos são uma volta inteira. Faltam 2: direita, baixo.',
    },
    {
      tema: 'Combinar sem esquecer',
      aula: 7,
      enunciado:
        'Há 4 sabores de sorvete e 2 tipos de casquinha. Quantos sorvetes diferentes dá para montar, com um sabor e uma casquinha?',
      figura: {
        desenho: 'sorvete',
        titulo: 'Sabores e casquinhas',
        descricao: 'Quatro bolas de sorvete de cores diferentes e duas casquinhas diferentes.',
        valores: { sabores: 4, casquinhas: 2 },
      },
      alternativas: ['8', '6', '4', '2', '16'],
      certa: 0,
      porques: {
        1: 'Somou 4 e 2. Cada sabor vai com cada casquinha.',
        2: '4 são só os sabores.',
        3: '2 são só as casquinhas.',
        4: 'Seriam 16 com 4 casquinhas. São só 2.',
      },
      comoPensar: 'Cada sabor vai com as 2 casquinhas: 2 + 2 + 2 + 2 = 8 sorvetes.',
    },
    {
      tema: 'A balança em equilíbrio',
      aula: 9,
      enunciado:
        'Duas caixas iguais e 2 bolinhas pesam o mesmo que 8 bolinhas. Quantas bolinhas há em cada caixa?',
      figura: {
        desenho: 'balanca',
        titulo: 'A balança em equilíbrio',
        descricao:
          'Numa balança equilibrada, de um lado há duas caixas com ponto de interrogação e 2 bolinhas; do outro, 8 bolinhas.',
        valores: { caixas: 2, soltasEsq: 2, direita: 8 },
      },
      alternativas: ['4', '6', '2', '5', '3'],
      certa: 4,
      porques: {
        0: 'Com 4 em cada caixa, seriam 10 de um lado.',
        1: '6 é o que as duas caixas têm juntas.',
        2: 'Com 2 em cada caixa, seriam 6 de um lado.',
        3: 'Com 5 em cada caixa, seriam 12 de um lado.',
      },
      comoPensar: 'Tire 2 bolinhas dos dois lados: as duas caixas pesam 6. Cada caixa tem 3.',
    },
    {
      tema: 'Caminhos na malha',
      aula: 10,
      enunciado:
        'Da casa até a escola, andando só para a direita ou para cima, quantos caminhos diferentes existem?',
      figura: {
        desenho: 'caminhos',
        titulo: 'A malha das ruas',
        descricao:
          'Uma malha de ruas com 2 quadras para a direita e 2 para cima. A casa fica embaixo, à esquerda, e a escola em cima, à direita.',
        valores: { colunas: 2, linhas: 2 },
      },
      alternativas: ['4', '9', '3', '6', '5'],
      certa: 3,
      porques: {
        0: '4 são as quadras da malha.',
        1: '9 são as esquinas.',
        2: 'Esses são só os que começam para a direita.',
        4: 'Faltou um. Conte pelas esquinas.',
      },
      comoPensar:
        'Conte pelas esquinas: cada uma soma a de baixo com a da esquerda. A escola fica com 6.',
    },
    {
      tema: 'Quando os sinais tocam juntos',
      aula: 12,
      enunciado:
        'O sino toca a cada 3 minutos e a buzina, a cada 6. Agora tocaram juntos. Nos próximos 12 minutos, quantas vezes vão tocar juntos de novo?',
      figura: {
        desenho: 'sinais',
        titulo: 'A linha do tempo',
        descricao:
          'Uma linha do tempo de 0 a 6 minutos: o sino toca no 0, no 3 e no 6; a buzina toca no 0 e no 6. Depois, reticências até o minuto 12, com um ponto de interrogação.',
        valores: { a: 3, b: 6, mostra: 6, ate: 12 },
      },
      alternativas: ['4', '2', '6', '1', '3'],
      certa: 1,
      porques: {
        0: '4 são os toques do sino.',
        2: '6 é de quanto em quanto eles tocam juntos.',
        3: 'Faltou o minuto 12: ele também conta.',
        4: 'Contou o agora? A pergunta é depois dele.',
      },
      comoPensar: 'A buzina toca no 6 e no 12, e o sino também. Tocam juntos 2 vezes.',
    },
    {
      tema: 'Partes que se comparam',
      aula: 4,
      enunciado:
        'Três caixas têm 12 peças juntas. A segunda tem o dobro da primeira. A terceira tem 2 a mais que a segunda. Quantas peças há na terceira?',
      figura: {
        desenho: 'caixas',
        titulo: 'As barras das três caixas',
        descricao:
          'A 1ª caixa é uma barra, a 2ª são duas barras e a 3ª são duas barras e mais 2. Juntas, dão 12.',
        valores: {
          linhas: [
            [1, 0],
            [2, 0],
            [2, 2],
          ],
          total: 12,
        },
      },
      alternativas: ['4', '2', '6', '8', '5'],
      certa: 2,
      porques: {
        0: '4 é a segunda caixa.',
        1: '2 é a primeira caixa.',
        3: 'Com 8 na terceira, o total passaria de 12.',
        4: 'Com 5 na terceira, a segunda teria 3. E 3 não é o dobro de nenhum número.',
      },
      comoPensar:
        'As barras: uma barra, duas barras e duas barras mais 2. Cinco barras e 2 são 12, então a barra vale 2. A terceira tem 4 + 2 = 6.',
    },
    {
      tema: 'Garantir no pior caso',
      aula: 13,
      enunciado:
        'Na gaveta há meias azuis, vermelhas e verdes. Sem olhar, quantas meias você precisa tirar para ter certeza de pegar duas da mesma cor?',
      figura: {
        desenho: 'meias',
        titulo: 'A gaveta de meias',
        descricao: 'Uma gaveta com meias azuis, vermelhas e verdes misturadas.',
        valores: {
          cores: ['azul', 'vermelha', 'verde'],
          quantas: 9,
          legenda: 'azuis, vermelhas e verdes',
        },
      },
      alternativas: ['2', '3', '6', '5', '4'],
      certa: 4,
      porques: {
        0: 'Com 2, podem sair de cores diferentes.',
        1: 'Com 3, pode sair uma de cada cor.',
        2: 'Com 6 dá certo, mas dá com menos.',
        3: 'Com 5 dá certo, mas dá com menos.',
      },
      comoPensar: 'No pior caso sai uma de cada cor: 3 meias diferentes. A 4ª repete uma cor.',
    },
    {
      tema: 'A fila contada pelos dois lados',
      aula: 4,
      enunciado: 'Na fila, a Debinha é a 4ª da frente e a 3ª de trás. Quantas crianças há na fila?',
      figura: {
        desenho: 'fila',
        titulo: 'A fila',
        descricao:
          'Uma fila com a primeira criança, reticências, a Debinha, reticências e a última criança. A Debinha é a 4ª da frente e a 3ª de trás.',
        valores: { frente: 4, tras: 3, nome: 'Debinha' },
      },
      alternativas: ['6', '7', '5', '4', '12'],
      certa: 0,
      porques: {
        1: 'Somou 4 e 3: a Debinha foi contada duas vezes.',
        2: 'Faltou uma: antes dela há 3 e depois, 2.',
        3: '4 é a posição dela, de frente.',
        4: 'Não é vezes: some e conte a Debinha uma vez só.',
      },
      comoPensar: '3 crianças antes dela, a Debinha e 2 depois: 3 + 1 + 2 = 6.',
    },
    {
      tema: 'Dias da semana',
      aula: 17,
      enunciado: 'Hoje é segunda-feira. Que dia da semana vai ser daqui a 10 dias?',
      figura: {
        desenho: 'calendario',
        titulo: 'A semana',
        descricao:
          'Os dias da semana de segunda a domingo. Hoje é segunda. A pergunta: daqui a 10 dias.',
        valores: { hoje: 'seg', dias: 10 },
      },
      alternativas: ['quarta', 'sexta', 'sábado', 'quinta', 'segunda'],
      certa: 3,
      porques: {
        0: 'Quarta é daqui a 9 dias. Faltou um.',
        1: 'Sexta é daqui a 11 dias. Passou um.',
        2: 'Sábado é daqui a 12 dias. Passou dois.',
        4: 'Segunda é daqui a 7 dias. Ainda faltam 3.',
      },
      comoPensar: 'Daqui a 7 dias é segunda de novo. Mais 3 dias: terça, quarta, quinta.',
    },
  ],
}
