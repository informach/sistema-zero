import type { ProvaDoInventor } from './tipos'

/**
 * OBMEP 1 · 1ª fase do Inventor (versão 2): as 20 questões autorais do canvas do simulado do
 * Inventor (11 e 12 anos), uma por aula do curso, do mais fácil ao mais difícil, em 4 trechos de 5.
 * A certa aparece quatro vezes em cada letra; cada errada tem o porquê do engano, conferido por
 * script no canvas.
 */
export const OBMEP_1_FASE_1: ProvaDoInventor = {
  arquivo: 'obmep-1-fase-1',
  titulo: 'OBMEP 1 · 1ª fase',
  pausas: [5, 10, 15],
  questoes: [
    {
      tema: 'Comparar frações de um mesmo inteiro',
      aula: 2,
      treino: { nivel: 'basico', jogo: 1, caso: 'mo.inventor.fracoes.basic.1' },
      enunciado:
        'Dedé pintou ⅔ de um painel de 12 quadradinhos. Debinha pintou ¾ de outro painel igual. Quantos quadradinhos Debinha pintou a mais que Dedé?',
      figura: {
        desenho: 'coe-murais',
        titulo: 'Os dois painéis',
        descricao:
          'Dois painéis do mesmo tamanho, cada um com 12 quadradinhos. O de Dedé está dividido em 3 partes iguais, com 2 pintadas. O de Debinha está dividido em 4 partes iguais, com 3 pintadas.',
        valores: {
          grades: [
            [3, 1],
            [4, 1],
          ],
          pintadas: [2, 3],
          nomes: ['Dedé', 'Debinha'],
          legenda: 'cada painel tem 12 quadradinhos',
        },
      },
      alternativas: ['8', '9', '1', '17', '3'],
      certa: 2,
      porques: {
        0: '8 são os quadradinhos de Dedé.',
        1: '9 são os quadradinhos de Debinha. A pergunta é quantos a mais.',
        3: 'Somou os dois. A pergunta é a diferença.',
        4: '3 é o que falta pintar no painel de Debinha.',
      },
      comoPensar:
        'Um terço de 12 é 4, então ⅔ são 8. Um quarto de 12 é 3, então ¾ são 9. Debinha pintou 9 − 8 = 1 a mais.',
      simbolos: '¾ − ⅔ = 9/12 − 8/12 = 1/12 do painel: 1 quadradinho.',
    },
    {
      tema: 'Desconto em porcentagem',
      aula: 3,
      treino: { nivel: 'basico', jogo: 4, caso: 'mo.inventor.porcentagem.basic.3' },
      enunciado:
        'Uma camiseta custa 80 reais. Na promoção, ela tem 15% de desconto. Quanto custa a camiseta na promoção?',
      figura: {
        desenho: 'in-etiqueta',
        titulo: 'A etiqueta da promoção',
        descricao: 'Etiqueta: camiseta, 80 reais, com 15% de desconto.',
        valores: {},
      },
      alternativas: ['68', '65', '12', '92', '72'],
      certa: 0,
      porques: {
        1: 'Tirou 15 reais. 15% de 80 não são 15 reais.',
        2: '12 reais é o desconto. Falta tirar do preço.',
        3: 'Somou o desconto em vez de tirar.',
        4: 'Tirou só 10%. Faltam os outros 5%.',
      },
      comoPensar:
        '10% de 80 é 8. 5% é a metade disso: 4. O desconto é 8 + 4 = 12. Na promoção: 80 − 12 = 68 reais.',
      simbolos: '80 × 0,85 = 68: pagar 85% do preço.',
    },
    {
      tema: 'Números negativos no termômetro',
      aula: 21,
      treino: { nivel: 'basico', jogo: 3, caso: 'mo.inventor.medidas-unidades.basic.1' },
      enunciado:
        'De manhã o termômetro marcava −3 °C. À tarde a temperatura subiu 8 graus e, à noite, caiu 6 graus. Que temperatura marcava à noite?',
      figura: {
        desenho: 'in-termometro',
        titulo: 'O termômetro do dia',
        descricao: 'Termômetro de −10 a 10 graus, marcando −3 de manhã.',
        valores: {},
      },
      alternativas: ['5 °C', '−5 °C', '17 °C', '−1 °C', '2 °C'],
      certa: 3,
      porques: {
        0: '5 °C é a temperatura da tarde. Falta a queda de 6.',
        1: 'Subir 8 é ir para cima no termômetro, não para baixo.',
        2: 'Somou 3, 8 e 6. Os sentidos são diferentes.',
        4: 'Fez 8 − 6 e esqueceu o ponto de partida, −3.',
      },
      comoPensar:
        'Ande no termômetro: de −3, subir 8 passa pelo zero e chega a 5. Cair 6 a partir de 5 passa do zero de novo: −1 °C.',
      simbolos: '−3 + 8 − 6 = −1',
    },
    {
      tema: 'Coordenadas no plano',
      aula: 10,
      treino: { nivel: 'basico', jogo: 15, caso: 'mo.inventor.coordenadas.basic.2' },
      enunciado:
        'Três cantos de um retângulo estão em A = (1, 1), B = (6, 1) e C = (6, 4). Onde fica o quarto canto, D?',
      figura: {
        desenho: 'in-plano-pontos',
        titulo: 'Três cantos do retângulo',
        descricao: 'Malha com os pontos A em (1, 1), B em (6, 1) e C em (6, 4).',
        valores: {},
      },
      alternativas: ['(4, 1)', '(1, 4)', '(6, 6)', '(4, 6)', '(1, 6)'],
      certa: 1,
      porques: {
        0: 'Trocou a ordem: primeiro vem a posição na horizontal.',
        2: 'Esse ponto não fecha um retângulo com A, B e C.',
        3: 'Trocou x e y do ponto C. D fica acima de A.',
        4: 'Usou o 6 de B e C. D fica na linha de C.',
      },
      comoPensar:
        'D fica acima de A, na mesma vertical: o primeiro número é 1, como o de A. E fica na mesma altura de C: o segundo número é 4, como o de C. D = (1, 4).',
    },
    {
      tema: 'Padrão que cresce',
      aula: 9,
      treino: { nivel: 'basico', jogo: 11, caso: 'padroes-1#6' },
      enunciado:
        'A 1ª figura tem 3 bolinhas, a 2ª tem 5 e a 3ª tem 7. Seguindo o padrão, qual figura terá 41 bolinhas?',
      figura: {
        desenho: 'in-padrao-l',
        titulo: 'As figuras de bolinhas',
        descricao: 'Três figuras de bolinhas em forma de L, com 3, 5 e 7 bolinhas.',
        valores: {},
      },
      alternativas: ['a 21ª', 'a 19ª', 'a 40ª', 'a 14ª', 'a 20ª'],
      certa: 4,
      porques: {
        0: 'A 21ª tem 43 bolinhas. Confira com a tabela.',
        1: 'A 19ª tem 39. Falta um passo.',
        2: 'Tirou 1 de 41 e parou. Falta dividir por 2: cada figura ganha 2.',
        3: 'Dividiu 41 por 3, as bolinhas da 1ª figura.',
      },
      comoPensar:
        'Monte a tabela: figura 1 → 3, 2 → 5, 3 → 7. As bolinhas são o dobro do número da figura, mais 1. 41 − 1 = 40, e 40 é o dobro de 20.',
      simbolos: 'figura n: 2 × n + 1 bolinhas. 2 × 20 + 1 = 41.',
    },
    {
      tema: 'Escala de um mapa',
      aula: 4,
      treino: { nivel: 'basico', jogo: 4, caso: 'mo.inventor.proporcao.basic.2' },
      enunciado:
        'Num mapa, 2 cm valem 5 km. A trilha mede 7 cm no mapa. Quantos quilômetros a trilha tem de verdade?',
      figura: {
        desenho: 'in-mapa-escala',
        titulo: 'A trilha no mapa',
        descricao:
          'Mapa com uma trilha de 7 centímetros e a escala: 2 centímetros valem 5 quilômetros.',
        valores: {},
      },
      alternativas: ['35', '17,5', '14', '12', '15'],
      certa: 1,
      porques: {
        0: 'Usou 1 cm = 5 km. Na escala, são 2 cm para 5 km.',
        2: 'Multiplicou 7 por 2.',
        3: 'Somou 7 e 5.',
        4: '6 cm dão 15 km. Falta 1 cm, que vale 2,5 km.',
      },
      comoPensar:
        '1 cm vale metade de 5 km: 2,5 km. 7 cm valem 7 × 2,5 = 17,5 km. Conferindo: 6 cm são 15 km, e mais 1 cm dá 17,5.',
      simbolos: '7 ÷ 2 × 5 = 17,5',
    },
    {
      tema: 'Ciclos do calendário',
      aula: 31,
      treino: { nivel: 'basico', jogo: 10, caso: 'mo.inventor.calendario.basic.1' },
      enunciado: 'Hoje é segunda-feira. Que dia da semana será daqui a 100 dias?',
      figura: {
        desenho: 'in-semana',
        titulo: 'A roda da semana',
        descricao: 'Os 7 dias da semana numa roda, com segunda-feira marcada como hoje.',
        valores: {},
      },
      alternativas: ['segunda-feira', 'terça-feira', 'quinta-feira', 'sábado', 'quarta-feira'],
      certa: 4,
      porques: {
        0: '100 não é múltiplo de 7: sobram 2 dias.',
        1: 'Andou só 1 dia depois das semanas inteiras. O resto é 2.',
        2: 'Andou 3 dias. O resto de 100 por 7 é 2.',
        3: 'Contou os 2 dias para trás.',
      },
      comoPensar:
        'A cada 7 dias volta a ser segunda. 98 = 14 × 7, então daqui a 98 dias é segunda. Mais 2 dias: quarta-feira.',
      simbolos: '100 = 14 × 7 + 2',
    },
    {
      tema: 'Ângulos do triângulo',
      aula: 11,
      treino: { nivel: 'basico', jogo: 18, caso: 'mo.inventor.angulos.basic.1' },
      enunciado:
        'Num triângulo, um ângulo é reto e outro mede o dobro do terceiro. Quanto mede o maior dos dois ângulos que não são retos?',
      figura: {
        desenho: 'in-triangulo-reto',
        titulo: 'O triângulo com um ângulo reto',
        descricao: 'Triângulo com um ângulo reto. Um dos outros ângulos é o dobro do terceiro.',
        valores: {},
      },
      alternativas: ['60°', '30°', '45°', '90°', '120°'],
      certa: 0,
      porques: {
        1: '30° é o menor dos dois.',
        2: '45° e 45° são iguais. Um tem que ser o dobro do outro.',
        3: 'O reto já tem 90°. Os outros dois somam 90°.',
        4: 'Usou 180° para os dois. O ângulo reto já ocupa 90°.',
      },
      comoPensar:
        'Os três ângulos somam 180°. Tirando o reto, sobram 90° para dividir em 3 partes iguais: uma para o menor e duas para o maior. Cada parte tem 30°; o maior tem 60°.',
      simbolos: 'a + 2a = 90 → a = 30, 2a = 60',
    },
    {
      tema: 'Média e o valor que falta',
      aula: 20,
      treino: { nivel: 'basico', jogo: 23, caso: 'mo.inventor.dados.basic.4' },
      enunciado:
        'Dedé tirou 6, 8, 7 e 9 nas quatro primeiras provas. Que nota ele precisa tirar na 5ª prova para a média das cinco ser 8?',
      figura: {
        desenho: 'inb-colunas',
        titulo: 'As notas de Dedé',
        descricao:
          'Gráfico de colunas com as notas 6, 8, 7 e 9. O lugar da 5ª nota está vazio, com um ponto de interrogação.',
        valores: {
          titulo: 'Notas de Dedé',
          numeros: [6, 8, 7, 9, 0],
          rotulos: ['1ª', '2ª', '3ª', '4ª', '5ª: ?'],
          legenda: 'média das cinco provas: 8',
        },
      },
      alternativas: ['8', '7,5', '9', '10', '40'],
      certa: 3,
      porques: {
        0: 'Tirar 8 deixa a média abaixo de 8: as quatro primeiras somam 30.',
        1: '7,5 é a média das quatro primeiras.',
        2: 'Com 9, a soma é 39 e a média fica 7,8.',
        4: '40 é o total das cinco notas, não a 5ª.',
      },
      comoPensar:
        'Para a média de 5 notas ser 8, a soma tem que ser 5 × 8 = 40. As quatro primeiras somam 30. Falta 40 − 30 = 10.',
    },
    {
      tema: 'Área de um triângulo na malha',
      aula: 12,
      treino: { nivel: 'basico', jogo: 17, caso: 'mo.inventor.perimetro.basic.4' },
      enunciado: 'Na malha, cada quadradinho tem 1 cm². Qual é a área do triângulo azul?',
      figura: {
        desenho: 'in-triangulo-malha',
        titulo: 'O triângulo na malha',
        descricao:
          'Malha de quadradinhos de 1 centímetro quadrado. O triângulo tem base de 6 quadradinhos e altura de 4, com o topo a 2 quadradinhos da ponta esquerda.',
        valores: {},
      },
      alternativas: ['24 cm²', '8 cm²', '12 cm²', '16 cm²', '10 cm²'],
      certa: 2,
      porques: {
        0: '24 é o retângulo 6 por 4 inteiro. O triângulo ocupa a metade.',
        1: '8 são só os quadradinhos inteiros. Os pedaços também contam.',
        3: 'Contou como inteiro cada quadradinho que o triângulo toca.',
        4: 'Somou a base e a altura: 6 + 4. A área multiplica.',
      },
      comoPensar:
        'Cerque o triângulo com o retângulo 6 por 4: 24 cm². Corte pela altura: cada pedaço do triângulo é metade de um retângulo menor. O triângulo é metade de 24: 12 cm².',
      simbolos: 'base × altura ÷ 2 = 6 × 4 ÷ 2 = 12',
    },
    {
      tema: 'Trocar para comparar',
      aula: 8,
      treino: { nivel: 'basico', jogo: 12, caso: 'mo.inventor.equacao.basic.4' },
      enunciado:
        'Duas maçãs pesam o mesmo que três laranjas. Uma maçã e uma laranja juntas pesam 250 g. Quanto pesa uma maçã?',
      figura: {
        desenho: 'in-balancas',
        titulo: 'As duas balanças',
        descricao:
          'Balança 1: duas maçãs equilibram três laranjas. Balança 2: uma maçã e uma laranja equilibram 250 gramas.',
        valores: {},
      },
      alternativas: ['100 g', '125 g', '250 g', '150 g', '200 g'],
      certa: 3,
      porques: {
        0: '100 g é o peso da laranja.',
        1: 'Dividiu 250 ao meio, mas maçã e laranja não pesam o mesmo.',
        2: '250 g são a maçã e a laranja juntas.',
        4: 'Com 200 g, a laranja teria 50 g, e duas maçãs não pesariam três laranjas.',
      },
      comoPensar:
        'Dobre a balança 2: duas maçãs e duas laranjas pesam 500 g. Troque as duas maçãs por três laranjas: cinco laranjas pesam 500 g. Cada laranja tem 100 g, e a maçã, 250 − 100 = 150 g.',
    },
    {
      tema: 'Contar com uma restrição',
      aula: 14,
      treino: { nivel: 'basico', jogo: 5, caso: 'mo.inventor.operacoes.basic.3' },
      enunciado:
        'Há 2 pães, 3 recheios e 4 sucos. Um lanche leva um de cada, mas pão integral não combina com atum. Quantos lanches diferentes dá para montar?',
      figura: {
        desenho: 'in-lanche',
        titulo: 'As escolhas do lanche',
        descricao:
          'Pães francês e integral; recheios queijo, frango e atum; sucos uva, laranja, caju e manga. Integral e atum estão riscados juntos.',
        valores: {},
      },
      alternativas: ['24', '20', '9', '23', '18'],
      certa: 1,
      porques: {
        0: '24 conta também os lanches de pão integral com atum.',
        2: 'Somou 2 + 3 + 4. Cada pão combina com cada recheio e cada suco.',
        3: 'Tirou só 1 lanche. Integral com atum vai com 4 sucos.',
        4: 'Tirou 6 lanches. São 4: um para cada suco.',
      },
      comoPensar:
        'Sem a regra: 2 pães × 3 recheios × 4 sucos = 24 lanches. Os proibidos são integral com atum, com qualquer um dos 4 sucos: 4 lanches. Sobram 24 − 4 = 20.',
    },
    {
      tema: 'Chance como fração',
      aula: 16,
      treino: { nivel: 'basico', jogo: 22, caso: 'mo.inventor.probabilidade.basic.2' },
      enunciado:
        'Numa urna há 3 bolas azuis e 5 vermelhas. Quantas bolas azuis é preciso acrescentar para a chance de sair azul ficar igual à de sair vermelha?',
      figura: {
        desenho: 'in-urna',
        titulo: 'A urna de bolas',
        descricao: 'Urna com 3 bolas azuis e 5 vermelhas.',
        valores: {},
      },
      alternativas: ['2', '5', '1', '8', '4'],
      certa: 0,
      porques: {
        1: 'Com 5 a mais, seriam 8 azuis e 5 vermelhas.',
        2: 'Com 1 a mais, seriam 4 azuis e 5 vermelhas.',
        3: '8 é o total de bolas de agora.',
        4: 'Com 4 a mais, seriam 7 azuis e 5 vermelhas.',
      },
      comoPensar:
        'A chance fica igual quando há tantas azuis quanto vermelhas. Hoje são 3 azuis e 5 vermelhas: faltam 2 azuis. Com 5 e 5, a chance de cada cor é ½.',
    },
    {
      tema: 'Garantir no pior caso',
      aula: 15,
      treino: { nivel: 'basico', jogo: 9, caso: 'mo.inventor.gavetas.basic.3' },
      enunciado:
        'Quantos alunos, no mínimo, garantem que pelo menos 3 deles nasceram no mesmo dia da semana?',
      figura: {
        desenho: 'in-dias-caixas',
        titulo: 'Os dias da semana',
        descricao: 'Sete caixas, uma para cada dia da semana, ainda vazias.',
        valores: {},
      },
      alternativas: ['14', '21', '8', '3', '15'],
      certa: 4,
      porques: {
        0: 'Com 14, pode haver 2 em cada dia e nenhum dia com 3.',
        1: '21 garante, mas dá com menos.',
        2: '8 garante só 2 no mesmo dia.',
        3: 'Com 3, podem ser 3 dias diferentes.',
      },
      comoPensar:
        'No pior caso, os dias enchem por igual: 2 alunos em cada um dos 7 dias são 14, sem 3 no mesmo dia. O 15º aluno cai num dia que já tem 2.',
      simbolos: '2 × 7 + 1 = 15',
    },
    {
      tema: 'O que não muda',
      aula: 6,
      treino: { nivel: 'basico', jogo: 8, caso: 'mo.inventor.paridade.basic.2' },
      enunciado:
        'Há 25 cartas, todas com a face para cima. Em cada jogada, você vira exatamente 2 cartas, quaisquer. Depois de várias jogadas, quantas podem estar com a face para cima?',
      figura: {
        desenho: 'in-cartas',
        titulo: 'As cartas na mesa',
        descricao:
          'Fileira de cartas, todas com a face para cima, e reticências. O aviso diz: em cada jogada, virar 2 cartas.',
        valores: {},
      },
      alternativas: ['0', '10', '13', '24', '12'],
      certa: 2,
      porques: {
        0: 'Zero é par. A quantidade para cima muda de 2 em 2 ou fica igual: começa em 25, ímpar, e continua ímpar.',
        1: '10 é par. De 25, tirando ou pondo 2 por vez, só se chega a números ímpares.',
        3: 'De 25, virar 2 para baixo dá 23. Não dá para chegar a 24.',
        4: '12 é par. Confira o que acontece com a quantidade em cada jogada.',
      },
      comoPensar:
        'Em cada jogada, as cartas para cima aumentam 2, diminuem 2 ou ficam iguais (uma sobe e outra desce). Começando em 25, a quantidade é sempre ímpar. Das alternativas, só 13 é ímpar.',
    },
    {
      tema: 'Restos que se repetem',
      aula: 5,
      treino: { nivel: 'basico', jogo: 7, caso: 'mo.inventor.multiplicar-decompor.basic.3' },
      enunciado: 'Quantos números de 1 a 100 deixam resto 2 quando divididos por 7?',
      figura: {
        desenho: 'in-restos',
        titulo: 'De 7 em 7',
        descricao: 'Os números 2, 9, 16, 23 e 30, de 7 em 7, e depois reticências.',
        valores: {},
      },
      alternativas: ['15', '14', '16', '7', '13'],
      certa: 0,
      porques: {
        1: 'Esqueceu o primeiro, o próprio 2, ou o último, o 100.',
        2: 'Contou um a mais: depois do 100 viria o 107.',
        3: 'Confundiu o divisor com a quantidade.',
        4: 'Faltaram o 2 e o 100.',
      },
      comoPensar:
        'São 2, 9, 16, … de 7 em 7. O último até 100 é o próprio 100, porque 98 é múltiplo de 7. Do 2 ao 100 são 98 ÷ 7 = 14 saltos, e com o 2 são 15 números.',
      simbolos: '7 × k + 2, com k de 0 a 14: 15 números',
    },
    {
      tema: 'Testar cada caso',
      aula: 17,
      treino: { nivel: 'basico', jogo: 14, caso: 'mo.inventor.fila.basic.3' },
      enunciado:
        'Sobre quem quebrou o vaso, Debinha diz: “Foi a Helena”. Helena diz: “Foi o Dedé”. Dedé diz: “Não fui eu”. Só uma fala é mentira. Quem quebrou?',
      figura: {
        desenho: 'ine-ilha',
        titulo: 'O que cada um disse',
        descricao: 'Debinha diz: foi a Helena. Helena diz: foi o Dedé. Dedé diz: não fui eu.',
        valores: {
          nomes: ['Debinha', 'Helena', 'Dedé'],
          falas: ['Foi a Helena.', 'Foi o Dedé.', 'Não fui eu.'],
        },
      },
      alternativas: ['Debinha', 'Dedé', 'Helena', 'Debinha ou Dedé', 'Não dá para saber'],
      certa: 2,
      porques: {
        0: 'Se foi a Debinha, as falas de Debinha e de Helena seriam mentira: duas.',
        1: 'Se foi o Dedé, as falas de Debinha e de Dedé seriam mentira: duas.',
        3: 'Nos dois casos sobram duas mentiras. Teste cada um.',
        4: 'Dá: teste cada suspeito e conte as mentiras. Só um caso deixa uma.',
      },
      comoPensar:
        'Teste os três. Se foi a Debinha: Debinha mente, Helena mente, Dedé diz a verdade (duas mentiras). Se foi a Helena: só a Helena mente. Se foi o Dedé: Debinha e Dedé mentem. Foi a Helena.',
    },
    {
      tema: 'Montagem a partir de duas vistas',
      aula: 13,
      treino: { nivel: 'avancado', jogo: 20, caso: 'mo.inventor.circulo.advanced.1' },
      enunciado:
        'A figura mostra a vista de frente e a vista de cima de uma montagem de cubos iguais. No máximo, quantos cubos a montagem pode ter?',
      figura: {
        desenho: 'in-vistas',
        titulo: 'As duas vistas da montagem',
        descricao:
          'Vista de frente: três colunas com 2, 1 e 3 cubos. Vista de cima: 3 colunas e 2 fileiras, todas ocupadas.',
        valores: {},
      },
      alternativas: ['9', '6', '18', '12', '10'],
      certa: 3,
      porques: {
        0: '9 é o mínimo: o menor número que mostra as mesmas duas vistas.',
        1: '6 são os quadrados da vista de frente.',
        2: 'Pôs 3 cubos em todas as casas. A vista de frente limita cada coluna.',
        4: 'Faltou completar uma coluna atrás.',
      },
      comoPensar:
        'A vista de cima diz que há 6 pilhas: 3 colunas e 2 fileiras. A vista de frente diz a altura máxima de cada coluna: 2, 1 e 3. Com as duas fileiras cheias: 2 × (2 + 1 + 3) = 12.',
    },
    {
      tema: 'Contar organizando',
      aula: 7,
      treino: { nivel: 'basico', jogo: 5, caso: 'mo.inventor.contagem.basic.4' },
      enunciado: 'Quantos números de três algarismos têm a soma dos algarismos igual a 5?',
      figura: {
        desenho: 'in-algarismos',
        titulo: 'Os três algarismos',
        descricao: 'Três casas vazias para os algarismos, com a soma igual a 5.',
        valores: {},
      },
      alternativas: ['6', '15', '5', '21', '12'],
      certa: 1,
      porques: {
        0: 'Contou só os números sem zero, como 113 e 122. O 104 e o 500 também valem.',
        2: 'Contou só um número para cada centena.',
        3: 'Contou números que começam com zero, que não têm três algarismos.',
        4: 'Faltou a centena 3: 302, 311 e 320.',
      },
      comoPensar:
        'Organize pela centena. Com 1 na centena, dezena e unidade somam 4: 5 jeitos (104, 113, 122, 131, 140). Com 2: 4 jeitos. Com 3: 3. Com 4: 2. Com 5: só o 500. Total: 5 + 4 + 3 + 2 + 1 = 15.',
    },
    {
      tema: 'Procurar o maior',
      aula: 32,
      treino: { nivel: 'basico', jogo: 17, caso: 'medidas-recuperacao-2#2' },
      enunciado:
        'Helena tem 24 metros de cerca para um canteiro retangular. Cada lado mede um número inteiro de metros. Qual é a maior área que o canteiro pode ter?',
      figura: {
        desenho: 'in-cerca',
        titulo: 'O canteiro cercado',
        descricao: 'Canteiro retangular cercado, com 24 metros de cerca.',
        valores: {},
      },
      alternativas: ['35 m²', '32 m²', '144 m²', '24 m²', '36 m²'],
      certa: 4,
      porques: {
        0: '35 é a área de 5 por 7. Ainda dá para aumentar.',
        1: '32 é a área de 4 por 8.',
        2: 'Multiplicou 12 por 12. Os lados somam 12, não medem 12.',
        3: '24 é o comprimento da cerca, não a área.',
      },
      comoPensar:
        'Os quatro lados somam 24, então comprimento + largura = 12. Teste numa tabela: 1 × 11 = 11, 2 × 10 = 20, 3 × 9 = 27, 4 × 8 = 32, 5 × 7 = 35, 6 × 6 = 36. A maior é 36 m², com o quadrado 6 por 6 (o quadrado também é um retângulo).',
    },
  ],
}
