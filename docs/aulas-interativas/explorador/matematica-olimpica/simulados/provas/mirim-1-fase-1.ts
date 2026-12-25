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
      tema: 'O número que falta',
      aula: 21,
      treino: { nivel: 'avancado', jogo: 21, rodada: 3 },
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
      tema: 'Centenas e o valor de cada casa',
      aula: 1,
      treino: { nivel: 'basico', jogo: 19, rodada: 1 },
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
      tema: 'O colar que se repete',
      aula: 2,
      treino: { nivel: 'basico', jogo: 2, rodada: 3 },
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
      tema: 'A cor com mais chance',
      aula: 30,
      treino: { nivel: 'basico', jogo: 30, rodada: 3 },
      enunciado: 'Dedé vai tirar uma bola deste saco sem olhar. Qual cor tem mais chance de sair?',
      figura: {
        desenho: 'ano-saco',
        titulo: 'As bolas do saco',
        descricao: 'Um saco com 2 bolas azuis, 3 amarelas, 1 verde e 5 vermelhas.',
        valores: { cores: ['azul', 'amarela', 'verde', 'vermelha'], quantos: [2, 3, 1, 5] },
      },
      alternativas: ['azul', 'amarela', 'verde', 'preta', 'vermelha'],
      certa: 4,
      porques: {
        0: 'São só 2 azuis. Há cores com mais bolas.',
        1: 'São 3 amarelas. Outra cor tem mais.',
        2: 'Há 1 verde. É a cor com menos chance.',
        3: 'Não há bola preta no saco. É impossível ela sair.',
      },
      comoPensar:
        'Conte cada cor: 2 azuis, 3 amarelas, 1 verde e 5 vermelhas. A cor com mais bolas tem mais chance: a vermelha.',
    },
    {
      tema: 'Medir com a régua',
      aula: 5,
      treino: { nivel: 'basico', jogo: 5, rodada: 2 },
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
      treino: { nivel: 'basico', jogo: 8, rodada: 2 },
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
      tema: 'A vista do outro lado',
      aula: 27,
      treino: { nivel: 'basico', jogo: 27, rodada: 2 },
      enunciado:
        'Debinha colou três figuras no vidro da janela. De dentro, ela vê esta ordem. Dedé está do lado de fora. Que ordem ele vê, da esquerda para a direita?',
      figura: {
        desenho: 'ano-vidro',
        titulo: 'As figuras no vidro',
        descricao:
          'Uma janela vista de dentro, com três figuras no vidro. Da esquerda para a direita: sol, estrela e coração. A Debinha está do lado de dentro.',
        valores: { formas: ['sol', 'estrela', 'coracao'], nome: 'Debinha' },
      },
      alternativas: [
        'sol, estrela, coração',
        'estrela, sol, coração',
        'coração, sol, estrela',
        'coração, estrela, sol',
        'sol, coração, estrela',
      ],
      certa: 3,
      porques: {
        0: 'Essa é a ordem que a Debinha vê, do lado de dentro.',
        1: 'A estrela está no meio. Ela continua no meio para os dois.',
        2: 'As pontas trocaram, mas a estrela precisa ficar no meio.',
        4: 'O sol fica na ponta direita para quem está fora.',
      },
      comoPensar:
        'Do outro lado do vidro, esquerda e direita trocam. A figura do meio fica no meio. Dedé vê coração, estrela e sol.',
    },
    {
      tema: 'Girar um quarto de volta',
      aula: 6,
      treino: { nivel: 'intermediario', jogo: 6, rodada: 3 },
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
      tema: 'A caixa aberta e o sólido que ela forma',
      aula: 25,
      treino: { nivel: 'basico', jogo: 25, rodada: 3 },
      enunciado:
        'A Debinha abriu uma caixa e viu este papel. Que sólido ele forma quando dobra de novo?',
      figura: {
        desenho: 'ano-planificacao',
        titulo: 'A caixa aberta',
        descricao:
          'Um papel com um quadrado no meio e quatro triângulos em volta, um em cada lado do quadrado.',
        valores: { figura: 'planta-piramide' },
      },
      alternativas: ['pirâmide', 'cubo', 'cone', 'cilindro', 'esfera'],
      certa: 0,
      porques: {
        1: 'O cubo aberto tem 6 quadrados. Aqui só há 1.',
        2: 'O cone também tem ponta, mas o lado dele é curvo. Aqui há triângulos.',
        3: 'O cilindro aberto tem 2 círculos. Aqui não há nenhum.',
        4: 'A esfera é toda redonda. Ela não se monta com triângulos.',
      },
      comoPensar:
        'Embaixo há 1 quadrado. Os 4 triângulos sobem e se juntam numa ponta. É a pirâmide.',
    },
    {
      tema: 'A figura inteira no espelho',
      aula: 27,
      treino: { nivel: 'basico', jogo: 27, rodada: 1 },
      enunciado:
        'A linha rosa é um espelho. Quantos quadradinhos pintados a figura terá depois de completar o outro lado?',
      figura: {
        desenho: 'ano-espelho',
        titulo: 'A metade da figura',
        descricao:
          'Uma malha com um espelho em pé no meio. Do lado esquerdo há 7 quadradinhos pintados. O lado direito está vazio.',
        valores: { colunas: 4, linhas: 4, pintadas: [3, 6, 7, 9, 10, 11, 15] },
      },
      alternativas: ['7', '8', '12', '16', '14'],
      certa: 4,
      porques: {
        0: '7 é só o lado que já está pintado.',
        1: 'O espelho repete todos os quadradinhos, não só um.',
        2: 'Contou 6 de cada lado. São 7.',
        3: 'Contou 8 de cada lado. São 7.',
      },
      comoPensar:
        'O espelho repete cada quadradinho do outro lado. São 7 de um lado e 7 do outro: 7 + 7 = 14.',
    },
    {
      tema: 'Grupos iguais',
      aula: 22,
      treino: { nivel: 'basico', jogo: 22, rodada: 3 },
      enunciado: 'Na festa há 6 mesas como esta. Quantas crianças cabem sentadas ao todo?',
      figura: {
        desenho: 'ano-mesas',
        titulo: 'Uma das mesas',
        descricao:
          'Uma mesa redonda com 4 cadeiras em volta. Embaixo está escrito: 6 mesas iguais.',
        valores: { mesas: 6, lugares: 4 },
      },
      alternativas: ['10', '20', '28', '24', '16'],
      certa: 3,
      porques: {
        0: 'Somou 6 e 4. São 6 grupos de 4.',
        1: 'Contou só 5 mesas. São 6.',
        2: 'Contou 7 mesas. São 6.',
        4: 'Contou só 4 mesas. São 6.',
      },
      comoPensar: 'São 6 grupos de 4: 4 + 4 + 4 + 4 + 4 + 4 = 24. Também se diz 6 vezes 4.',
    },
    {
      tema: 'O relógio de ponteiros e a duração',
      aula: 28,
      treino: { nivel: 'basico', jogo: 17, rodada: 2 },
      enunciado:
        'O desenho animado começa na hora do relógio e dura 30 minutos. A que horas ele acaba?',
      figura: {
        desenho: 'ano-relogio',
        titulo: 'A hora do começo',
        descricao:
          'Um relógio de ponteiros. O ponteiro pequeno está entre o 2 e o 3. O ponteiro grande está no 8.',
        valores: { h: 2, m: 40 },
      },
      alternativas: ['2:70', '3:10', '2:10', '3:40', '3:00'],
      certa: 1,
      porques: {
        0: 'O relógio não chega a 70 minutos. 60 minutos viram 1 hora.',
        2: 'Voltou 30 minutos. O desenho anda para a frente.',
        3: 'Somou 1 hora inteira. 30 minutos são meia hora.',
        4: 'Andou só 20 minutos. Faltam 10.',
      },
      comoPensar: 'O relógio marca 2:40. Com 20 minutos chega a 3:00. Faltam 10 minutos: 3:10.',
    },
    {
      tema: 'Partes que se comparam',
      aula: 4,
      treino: { nivel: 'basico', jogo: 4, rodada: 2 },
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
      tema: 'Duas compras que se comparam',
      aula: 14,
      treino: { nivel: 'basico', jogo: 14, rodada: 3 },
      enunciado: 'Os cadernos têm o mesmo preço, e os lápis também. Quanto custa um caderno?',
      figura: {
        desenho: 'ano-compras',
        titulo: 'As duas compras',
        descricao:
          'Primeira compra: 1 caderno e 1 lápis, 9 reais. Segunda compra: 1 caderno e 3 lápis, 15 reais.',
        valores: { lapis: [1, 3], totais: [9, 15] },
      },
      alternativas: ['6 reais', '3 reais', '9 reais', '5 reais', '12 reais'],
      certa: 0,
      porques: {
        1: '3 reais é o preço do lápis.',
        2: '9 reais pagam o caderno e o lápis juntos.',
        3: 'Com o caderno a 5, o lápis custaria 4. Então a segunda compra daria 17.',
        4: 'O caderno e o lápis juntos custam só 9.',
      },
      comoPensar:
        'A segunda compra tem 2 lápis a mais e custa 6 reais a mais. Cada lápis custa 3. O caderno custa 9 menos 3: 6 reais.',
    },
    {
      tema: 'Ontem, hoje e amanhã',
      aula: 17,
      treino: { nivel: 'basico', jogo: 17, rodada: 1 },
      enunciado: 'Anteontem foi domingo. Que dia da semana será depois de amanhã?',
      figura: {
        desenho: 'ano-dias',
        titulo: 'Cinco dias seguidos',
        descricao:
          'Cinco casas em fila: anteontem, ontem, hoje, amanhã e depois de amanhã. Na primeira está escrito domingo. Na última há um ponto de interrogação.',
        valores: {
          rotulos: ['anteontem', 'ontem', 'hoje', 'amanhã', 'depois de amanhã'],
          dia: 'domingo',
          sabe: 0,
          hoje: 2,
          pergunta: 4,
        },
      },
      alternativas: ['terça', 'quarta', 'sexta', 'quinta', 'sábado'],
      certa: 3,
      porques: {
        0: 'Terça é hoje. Ande mais dois dias.',
        1: 'Quarta é amanhã. Falta um dia.',
        2: 'Passou um dia. Conte uma casa por dia.',
        4: 'Passou dois dias. Conte uma casa por dia.',
      },
      comoPensar:
        'Anteontem foi domingo, ontem foi segunda e hoje é terça. Amanhã é quarta, e depois de amanhã, quinta.',
    },
  ],
}
