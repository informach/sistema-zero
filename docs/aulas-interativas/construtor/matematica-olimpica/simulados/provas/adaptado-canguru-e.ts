import type { ProvaDoConstrutor } from './tipos'

/**
 * Canguru E adaptado do Construtor (versão 3), no padrão do canvas do simulado do Construtor: 24
 * questões autorais em 3 blocos de 8 (3, 4 e 5 pontos), para o 5º ano, na linguagem da faixa (sem
 * álgebra; decimais com dinheiro; porcentagens de 25 em 25; plano só no 1º quadrante; chance como
 * fração; média fica para o Inventor). A criança não vê pontos nem desconto. A certa aparece
 * 5 vezes em A, B, C e D e 4 vezes em E.
 */
export const ADAPTADO_CANGURU_E: ProvaDoConstrutor = {
  arquivo: 'adaptado-canguru-e',
  titulo: 'Canguru E adaptado',
  pausas: [8, 16],
  questoes: [
    // 1–8 · 3 pontos
    {
      tema: 'Centavos que viram reais',
      aula: 19,
      treino: {
        nivel: 'avancado',
        jogo: 23,
        caso: 'mo.construtor.multiplicar-decompor.advanced.1',
      },
      pontos: 3,
      enunciado:
        'Dedé tem 3 moedas de 50 centavos, 4 moedas de 25 centavos e 2 moedas de 10 centavos. Quanto dinheiro ele tem?',
      figura: {
        desenho: 'coe-moedas',
        titulo: 'As moedas de Dedé',
        descricao:
          'Três grupos de moedas: 3 moedas de 50 centavos, 4 moedas de 25 centavos e 2 moedas de 10 centavos. Embaixo: 100 centavos fazem 1 real.',
        valores: { moedas: [50, 25, 10], quantas: [3, 4, 2] },
      },
      alternativas: ['R$ 27,00', 'R$ 2,50', 'R$ 2,70', 'R$ 0,85', 'R$ 2,07'],
      certa: 2,
      porques: {
        0: 'Leu 270 centavos como 27 reais. Cada 100 centavos fazem 1 real.',
        1: 'Esqueceu as 2 moedas de 10 centavos.',
        3: 'Somou uma moeda de cada tipo. Ele tem 9 moedas.',
        4: 'Escreveu 7 centavos. Depois dos 2 reais sobram 70 centavos.',
      },
      comoPensar:
        '3 moedas de 50 são 150 centavos; 4 de 25 são 100; 2 de 10 são 20. Juntos: 270 centavos. Cada 100 centavos fazem 1 real: R$ 2,70.',
    },
    {
      tema: 'Frações equivalentes com o mesmo inteiro',
      aula: 18,
      treino: { nivel: 'basico', jogo: 29, caso: 'mo.construtor.jogo.basic.29#1' },
      pontos: 3,
      enunciado:
        'Os murais são iguais. Debinha dividiu o seu em 10 partes iguais e pintou 4. Dedé dividiu o seu em 5 partes iguais. Quantas ele pinta para pintar o mesmo?',
      figura: {
        desenho: 'coe-murais',
        titulo: 'Os dois murais',
        descricao:
          'Dois murais retangulares do mesmo tamanho. O de Debinha está dividido em 10 partes iguais (5 colunas e 2 fileiras), com 4 partes da fileira de cima pintadas. O de Dedé está dividido em 5 partes iguais (5 colunas), sem nada pintado.',
        valores: {
          grades: [
            [5, 2],
            [5, 1],
          ],
          pintadas: [4, 0],
          nomes: ['Debinha', 'Dedé'],
        },
      },
      alternativas: ['2', '6', '4', '3', '5'],
      certa: 0,
      porques: {
        1: '6 são as partes que Debinha deixou sem pintar.',
        2: 'Contou o mesmo número de partes, mas as dele são o dobro das dela.',
        3: '3 são as partes que ficariam sem pintar no mural de Dedé.',
        4: '5 é o mural inteiro de Dedé. Ele pinta só uma parte.',
      },
      comoPensar:
        'Cada parte de Dedé vale 2 partes de Debinha. As 4 partes dela formam 2 pares: ele pinta 2 partes. Quatro décimos e dois quintos são a mesma parte do mural.',
    },
    {
      tema: 'Porcentagem que falta',
      aula: 23,
      treino: { nivel: 'basico', jogo: 13, caso: 'mo.construtor.porcentagem.basic.3' },
      pontos: 3,
      enunciado:
        'Cheio, o tanque leva 60 litros. Agora ele está 75% cheio. Quantos litros faltam para encher o tanque?',
      figura: {
        desenho: 'coe-tanque',
        titulo: 'O tanque de água',
        descricao:
          'Um tanque com marcas de 25%, 50%, 75% e 100%. A água chega à marca de 75%. Ao lado: cheio, 60 litros.',
        valores: { porcento: 75, cheio: '60 litros' },
      },
      alternativas: ['45', '25', '30', '35', '15'],
      certa: 4,
      porques: {
        0: '45 litros é a água que já está no tanque.',
        1: '25 é a porcentagem que falta, não os litros.',
        2: '30 litros faltariam com o tanque pela metade.',
        3: 'Tirou 25 de 60. Faltam 25% de 60, não 25 litros.',
      },
      comoPensar:
        'Falta 25%, que é um quarto. Um quarto de 60 litros é 15 litros. Confira: 75% são 45 litros, e 45 + 15 = 60.',
    },
    {
      tema: 'Andar no plano com coordenadas',
      aula: 28,
      treino: { nivel: 'basico', jogo: 10, caso: 'mo.construtor.caminhos.basic.2' },
      pontos: 3,
      enunciado:
        'No mapa, o barco está no ponto (2, 3). Ele anda 3 casas para a direita e 1 casa para cima. Em que ponto ele chega?',
      figura: {
        desenho: 'coe-plano',
        titulo: 'O barco no mapa',
        descricao:
          'Uma malha com eixos numerados de 0 a 7 (para a direita) e de 0 a 5 (para cima). O barco está no ponto (2, 3): 2 para a direita e 3 para cima.',
        valores: { ate: [7, 5], ponto: [2, 3], nome: 'barco' },
      },
      alternativas: ['(5, 3)', '(5, 4)', '(4, 5)', '(3, 6)', '(5, 2)'],
      certa: 1,
      porques: {
        0: 'Esqueceu de subir 1 casa.',
        2: 'Trocou a ordem: o primeiro número conta para a direita.',
        3: 'Trocou os passos: andou 1 para a direita e 3 para cima.',
        4: 'Desceu 1 casa em vez de subir.',
      },
      comoPensar:
        'Para a direita muda o primeiro número: 2 + 3 = 5. Para cima muda o segundo: 3 + 1 = 4. O barco chega em (5, 4).',
    },
    {
      tema: 'Ângulos retos nos polígonos',
      aula: 31,
      treino: { nivel: 'intermediario', jogo: 14, caso: 'mo.construtor.poligonos.intermediate.2' },
      pontos: 3,
      enunciado:
        'Quantos cantos com ângulo reto há, ao todo, nas cinco figuras desenhadas na malha?',
      figura: {
        desenho: 'coe-poligonos',
        titulo: 'Cinco figuras na malha',
        descricao:
          'Sobre uma malha de pontos, cinco figuras lado a lado: um quadrado, um retângulo, um triângulo com dois lados seguindo a malha, um trapézio com dois lados seguindo a malha e um losango em pé.',
        valores: { figuras: ['quadrado', 'retangulo', 'triangulo', 'trapezio', 'losango'] },
      },
      alternativas: ['8', '9', '19', '11', '15'],
      certa: 3,
      porques: {
        0: 'Contou só os do quadrado e do retângulo.',
        1: 'Esqueceu os 2 cantos retos do trapézio.',
        2: 'Contou todos os cantos. Nem todo canto é reto.',
        4: 'Contou os cantos do losango. Eles não são retos.',
      },
      comoPensar:
        'Canto reto é igual ao canto de um quadrado. Aqui, ele tem um lado deitado e um lado em pé. Quadrado: 4. Retângulo: 4. Triângulo: 1. Trapézio: 2. Losango: nenhum. 4 + 4 + 1 + 2 = 11.',
    },
    {
      tema: 'O que a pesquisa permite concluir',
      aula: 45,
      treino: { nivel: 'avancado', jogo: 20, caso: 'laboratorio.l14.cruzar-e-julgar' },
      pontos: 3,
      enunciado:
        'Debinha perguntou a cada colega da turma qual fruta prefere. Cada um respondeu uma vez. O que a pesquisa dela mostra?',
      figura: {
        desenho: 'cano-tracinhos',
        titulo: 'A pesquisa de Debinha',
        descricao:
          'Uma folha com a pergunta: que fruta você prefere? Tracinhos ao lado de cada fruta. Manga: 9. Uva: 6. Banana: 8. Maçã: 3. Embaixo: um tracinho para cada colega.',
        valores: {
          titulo: 'Que fruta você prefere?',
          nomes: ['manga', 'uva', 'banana', 'maçã'],
          votos: [9, 6, 8, 3],
          legenda: 'um tracinho para cada colega',
        },
      },
      alternativas: [
        'As crianças do Brasil preferem manga',
        'Na turma, a manga foi a mais escolhida',
        'Metade da turma escolheu manga',
        'Quem escolheu uva não gosta de banana',
        'Na turma, 4 colegas responderam',
      ],
      certa: 1,
      porques: {
        0: 'Só a turma respondeu. A pesquisa não fala das outras crianças do Brasil.',
        2: 'Responderam 26 colegas, e a metade é 13. A manga teve 9 votos.',
        3: 'A pergunta foi só a fruta preferida. Quem escolheu uva também pode gostar de banana.',
        4: '4 são as frutas da lista. Os colegas são os tracinhos: 26.',
      },
      comoPensar:
        'Conte os tracinhos: manga 9, uva 6, banana 8 e maçã 3. A manga teve mais votos. E a conclusão só vale para quem respondeu: a turma dela.',
    },
    {
      tema: 'Ampliar multiplica, não soma',
      aula: 30,
      treino: { nivel: 'avancado', jogo: 22, caso: 'mo.construtor.perimetro.advanced.2' },
      pontos: 3,
      enunciado:
        'Uma foto de 10 cm por 15 cm foi ampliada sem deformar. O lado menor passou a medir 20 cm. Quanto mede agora o lado maior?',
      figura: {
        desenho: 'coe-fotos',
        titulo: 'A foto ampliada',
        descricao:
          'À esquerda, a foto de 10 cm de largura e 15 cm de altura. Uma seta: ampliada. À direita, a foto maior, com 20 cm de largura e um ponto de interrogação na altura.',
        valores: { antes: [10, 15], depois: 20, unidade: 'cm' },
      },
      alternativas: ['30 cm', '25 cm', '15 cm', '45 cm', '60 cm'],
      certa: 0,
      porques: {
        1: 'Somou 10 cm, como no lado menor. Ampliar sem deformar dobra, não soma.',
        2: '15 cm era a medida antes da ampliação.',
        3: 'Triplicou. O lado menor só dobrou.',
        4: 'Multiplicou por 4. Os lados dobram; é a superfície que fica 4 vezes maior.',
      },
      comoPensar:
        'O lado menor foi de 10 para 20 cm: dobrou. Sem deformar, o maior também dobra: 15 + 15 = 30 cm.',
    },
    {
      tema: 'Troco com centavos',
      aula: 21,
      treino: { nivel: 'intermediario', jogo: 32, caso: 'mo.construtor.jogo.intermediate.32#1' },
      pontos: 3,
      enunciado:
        'Debinha comprou um caderno de R$ 12,50 e uma caneta de R$ 2,85. Pagou com uma nota de R$ 20,00. Quanto recebeu de troco?',
      figura: {
        desenho: 'coe-compras',
        titulo: 'A compra de Debinha',
        descricao:
          'Duas etiquetas: caderno, R$ 12,50; caneta, R$ 2,85. Ao lado, uma nota de R$ 20,00, usada para pagar.',
        valores: {
          itens: ['caderno', 'caneta'],
          precos: ['R$ 12,50', 'R$ 2,85'],
          nota: 'R$ 20,00',
        },
      },
      alternativas: ['R$ 5,65', 'R$ 7,50', 'R$ 4,65', 'R$ 15,35', 'R$ 5,35'],
      certa: 2,
      porques: {
        0: 'Trocou 1 real em centavos, mas não tirou esse real dos 5.',
        1: 'Esqueceu de pagar a caneta.',
        3: 'R$ 15,35 é o que ela gastou, não o troco.',
        4: 'Tirou 15 de 20 e deixou os 35 centavos como estavam.',
      },
      comoPensar:
        'Juntos: 12,50 + 2,85 = 15,35. De 15,35 até 16 faltam 65 centavos; de 16 até 20, mais 4 reais. Troco: R$ 4,65.',
    },
    // 9–16 · 4 pontos
    {
      tema: 'Volume contado em cubinhos',
      aula: 35,
      treino: { nivel: 'basico', jogo: 6, caso: 'mo.construtor.cubos.basic.4' },
      pontos: 4,
      enunciado:
        'Quantos cubinhos faltam para esta construção virar um bloco completo de 3 por 3 por 3 cubinhos? Não há buracos escondidos.',
      figura: {
        desenho: 'cp-cubos',
        titulo: 'A construção de cubinhos',
        descricao:
          'Uma construção de cubinhos sobre uma base de 3 por 3. Na fileira de trás, torres de 3, 3 e 2 cubinhos; na do meio, 3, 2 e 1; na da frente, 2, 1 e 1.',
        valores: {
          torres: [
            [3, 3, 2],
            [3, 2, 1],
            [2, 1, 1],
          ],
        },
      },
      alternativas: ['27', '6', '3', '9', '18'],
      certa: 3,
      porques: {
        0: '27 é o bloco inteiro. Parte dele já está montada.',
        1: 'Completou só a camada de cima.',
        2: 'Completou só a camada do meio.',
        4: '18 são os cubinhos que a construção já tem.',
      },
      comoPensar:
        'Camada de baixo: já está cheia. Camada do meio: tem 6 dos 9, faltam 3. Camada de cima: tem 3, faltam 6. Faltam 3 + 6 = 9. Confira: 27 − 18 = 9.',
    },
    {
      tema: 'Proporção com duas grandezas',
      aula: 25,
      treino: { nivel: 'intermediario', jogo: 24, caso: 'tempo-e-medidas-5#3' },
      pontos: 4,
      enunciado:
        'Uma torneira enche 12 litros em 3 minutos. Duas torneiras iguais a essa, abertas juntas, enchem quantos litros em 5 minutos?',
      figura: {
        desenho: 'coe-torneiras',
        titulo: 'As torneiras',
        descricao:
          'À esquerda, uma torneira sobre um balde: 12 litros em 3 minutos. À direita, duas torneiras juntas sobre um balde com ponto de interrogação: em 5 minutos.',
        valores: {
          torneiras: 2,
          litros: '12 litros',
          tempo: 'em 3 minutos',
          pergunta: 'em 5 minutos',
        },
      },
      alternativas: ['20', '24', '120', '8', '40'],
      certa: 4,
      porques: {
        0: '20 litros é o que uma torneira sozinha enche em 5 minutos.',
        1: 'Dobrou os 12 litros, mas eles são de 3 minutos, não de 5.',
        2: 'Multiplicou 12 por 2 e por 5. Primeiro ache quanto sai em 1 minuto.',
        3: '8 litros é o que as duas enchem em 1 minuto.',
      },
      comoPensar:
        'Em 1 minuto, uma torneira enche 12 ÷ 3 = 4 litros. Duas enchem 8 litros por minuto. Em 5 minutos: 8 + 8 + 8 + 8 + 8 = 40 litros.',
    },
    {
      tema: 'Três regiões: só um, os dois e nenhum',
      aula: 15,
      treino: { nivel: 'avancado', jogo: 21, caso: 'mo.construtor.conjuntos.advanced.4' },
      pontos: 4,
      enunciado:
        'Dos 40 convidados da festa, 26 comeram bolo, 21 tomaram sorvete e 4 não comeram nenhum dos dois. Quantos comeram só bolo?',
      figura: {
        desenho: 'coe-venn',
        titulo: 'Bolo e sorvete na festa',
        descricao:
          'Um quadro com os 40 convidados e dois círculos que se cruzam: bolo, 26, e sorvete, 21. Na parte só do bolo, um ponto de interrogação. Fora dos círculos: nenhum, 4.',
        valores: {
          esquerda: 'bolo: 26',
          direita: 'sorvete: 21',
          fora: 'nenhum: 4',
          total: '40 convidados',
          pergunta: 'esquerda',
          rotulo: 'só bolo',
        },
      },
      alternativas: ['15', '11', '10', '22', '5'],
      certa: 0,
      porques: {
        1: '11 são os que comeram bolo e tomaram sorvete.',
        2: '10 são os que tomaram só sorvete.',
        3: 'Tirou os 4 que não comeram nada dos 26 do bolo. Eles já estão fora.',
        4: 'Comparou bolo com sorvete. A pergunta é quem comeu só bolo.',
      },
      comoPensar:
        'Fora os 4, 36 convidados comeram alguma coisa. 26 + 21 = 47: quem comeu os dois foi contado duas vezes, então são 47 − 36 = 11. Só bolo: 26 − 11 = 15.',
    },
    {
      tema: 'O resto mostra a posição no ciclo',
      aula: 11,
      treino: { nivel: 'intermediario', jogo: 16, caso: 'padroes-iniciais-3#10' },
      pontos: 4,
      enunciado:
        'Debinha escreve a palavra CANGURU sem parar: CANGURUCANGURUCANGURU… Qual é a 100ª letra que ela escreve?',
      figura: {
        desenho: 'coe-palavra',
        titulo: 'A palavra repetida',
        descricao:
          'As letras C, A, N, G, U, R, U escritas duas vezes seguidas, cada uma numerada de 1 a 14. Depois, reticências e a pergunta: a 100ª letra?',
        valores: { palavra: 'CANGURU', repete: 2, pergunta: 'a 100ª letra: ?' },
      },
      alternativas: ['letra C', 'letra A', 'letra N', 'letra G', 'letra U'],
      certa: 1,
      porques: {
        0: 'Contou uma letra a menos. 98 letras fecham 14 palavras; a 100ª é a 2ª letra.',
        2: 'Contou uma letra a mais. Depois de 98 letras, a 100ª é a 2ª da palavra.',
        3: 'Contou 6 letras na palavra. CANGURU tem 7: o U aparece duas vezes.',
        4: 'Achou que 100 fecha uma palavra. 14 palavras são 98 letras.',
      },
      comoPensar:
        'Cada CANGURU tem 7 letras. 14 palavras são 98 letras. Sobram 2: C, A. A 100ª letra é A.',
    },
    {
      tema: 'Contar placares com uma tabela',
      aula: 5,
      treino: { nivel: 'intermediario', jogo: 4, caso: 'mo.construtor.contagem.intermediate.2' },
      pontos: 4,
      enunciado:
        'No jogo entre Azul e Verde, cada time marcou de 0 a 3 gols. Em quantos placares diferentes o Azul venceu?',
      figura: {
        desenho: 'coe-quadro',
        titulo: 'O quadro dos placares',
        descricao:
          'Um quadro vazio de 4 por 4: nas linhas, os gols do Azul (0, 1, 2 e 3); nas colunas, os gols do Verde (0, 1, 2 e 3). Cada casa é um placar.',
        valores: {
          linhas: ['0', '1', '2', '3'],
          colunas: ['0', '1', '2', '3'],
          rotuloLinhas: 'gols do Azul',
          rotuloColunas: 'gols do Verde',
        },
      },
      alternativas: ['10', '12', '6', '16', '4'],
      certa: 2,
      porques: {
        0: 'Somou as vitórias do Azul e os empates.',
        1: 'Contou as vitórias dos dois times.',
        3: '16 são todos os placares possíveis.',
        4: '4 são os empates.',
      },
      comoPensar:
        'Monte o quadro: gols do Azul nas linhas, do Verde nas colunas. O Azul vence quando faz mais gols: 1 a 0; 2 a 0, 2 a 1; 3 a 0, 3 a 1, 3 a 2. São 1 + 2 + 3 = 6.',
    },
    {
      tema: 'Somar intervalos iguais de tempo',
      aula: 41,
      treino: { nivel: 'intermediario', jogo: 21, caso: 'tempo-e-medidas-5#2' },
      pontos: 4,
      enunciado:
        'O primeiro ônibus sai às 6h40. Depois, sai um ônibus a cada 25 minutos. A que horas sai o 5º ônibus?',
      figura: {
        desenho: 'coe-horarios',
        titulo: 'Os horários dos ônibus',
        descricao:
          'Cinco cartões de ônibus em fila, do 1º ao 5º. Só o 1º tem horário: 6h40. Os outros têm ponto de interrogação, e entre um cartão e o seguinte está escrito: mais 25 minutos.',
        valores: { quantos: 5, primeiro: '6h40', intervalo: '+25 min' },
      },
      alternativas: ['7h40', '8h40', '7h55', '8h20', '8h45'],
      certa: 3,
      porques: {
        0: 'Contou 100 minutos como 1 hora. Uma hora tem 60 minutos.',
        1: 'Contou 100 minutos como 2 horas.',
        2: 'Essa é a hora do 4º ônibus.',
        4: 'Somou 5 intervalos. Do 1º ao 5º ônibus são 4.',
      },
      comoPensar:
        'Do 1º ao 5º ônibus são 4 intervalos: 4 vezes 25 = 100 minutos, que é 1 hora e 40 minutos. 6h40 + 1h40 = 8h20.',
    },
    {
      tema: 'Mesmo contorno, áreas diferentes',
      aula: 39,
      treino: { nivel: 'avancado', jogo: 22, caso: 'mo.construtor.perimetro.advanced.3' },
      pontos: 4,
      enunciado:
        'Com 18 metros de cerca, Dedé vai cercar uma horta retangular com lados de metros inteiros. Qual é a maior área possível, em metros quadrados?',
      figura: {
        desenho: 'coe-cerca',
        titulo: 'O terreno e a cerca',
        descricao:
          'Um terreno quadriculado de metro em metro, sem nenhuma horta desenhada. Ao lado, um rolo com 18 metros de cerca.',
        valores: { cerca: 18 },
      },
      alternativas: ['18', '81', '8', '14', '20'],
      certa: 4,
      porques: {
        0: '18 metros é o contorno, a cerca. A pergunta é a área.',
        1: 'Fez um quadrado de 9 por 9: o contorno dele seria 36 metros.',
        2: '8 é a menor área: a horta de 1 por 8.',
        3: 'A horta de 2 por 7 cabe, mas existe uma maior.',
      },
      comoPensar:
        'A cerca dá a volta: dois lados vizinhos somam 9 metros. Liste: 1 e 8 (área 8), 2 e 7 (14), 3 e 6 (18), 4 e 5 (20). A maior é 20.',
    },
    {
      tema: 'Chance como fração',
      aula: 20,
      treino: { nivel: 'intermediario', jogo: 31, caso: 'mo.construtor.jogo.intermediate.31#1' },
      pontos: 4,
      enunciado:
        'A roleta tem 8 partes iguais. Girando uma vez, qual é a chance de a seta parar numa parte azul ou verde?',
      figura: {
        desenho: 'coe-roleta',
        titulo: 'A roleta',
        descricao:
          'Uma roleta com 8 partes iguais: 3 azuis, 2 verdes, 2 amarelas e 1 vermelha, misturadas. No centro, a seta.',
        valores: {
          partes: ['azul', 'amarela', 'azul', 'verde', 'vermelha', 'azul', 'amarela', 'verde'],
        },
      },
      alternativas: ['1/2', '5/8', '3/8', '2/8', '5/3'],
      certa: 1,
      porques: {
        0: 'Pensou em 2 cores de 4. As cores não têm o mesmo número de partes.',
        2: 'Contou só as partes azuis.',
        3: 'Contou só as partes verdes.',
        4: 'Comparou as partes que servem com as que não servem. A chance compara com as 8.',
      },
      comoPensar:
        'São 8 partes iguais, todas com a mesma chance. Servem 3 azuis e 2 verdes: 5 partes. A chance é de 5 em 8, ou 5/8.',
    },
    // 17–24 · 5 pontos
    {
      tema: 'A escala do mapa',
      aula: 26,
      treino: { nivel: 'avancado', jogo: 35, caso: 'mo.construtor.jogo.advanced.35#1' },
      pontos: 5,
      enunciado:
        'No mapa, cada 2 centímetros valem 5 quilômetros de verdade. Quantos quilômetros tem a estrada inteira, da cidade até a praia?',
      figura: {
        desenho: 'cano-escala',
        titulo: 'A estrada no mapa',
        descricao:
          'Um mapa com uma estrada em três pedaços retos, da cidade até a praia: 4 centímetros, 3 centímetros e 5 centímetros. Embaixo, a escala: 2 centímetros no mapa valem 5 quilômetros.',
        valores: {
          pedacos: [4, 3, 5],
          barra: 2,
          escala: '2 cm no mapa valem 5 km',
          inicio: 'cidade',
          fim: 'praia',
        },
      },
      alternativas: ['12 km', '60 km', '15 km', '30 km', '24 km'],
      certa: 3,
      porques: {
        0: '12 são os centímetros da estrada no mapa. Falta passar para quilômetros.',
        1: 'Contou 5 quilômetros para cada centímetro. São 5 para cada 2 centímetros.',
        2: 'Contou 5 quilômetros para cada pedaço da estrada. Os pedaços têm tamanhos diferentes.',
        4: 'Contou 2 quilômetros para cada centímetro. A escala diz 5 quilômetros para cada 2 centímetros.',
      },
      comoPensar:
        'A estrada tem 4 + 3 + 5 = 12 centímetros no mapa. Em 12 centímetros cabem 6 grupos de 2, e cada grupo vale 5 quilômetros: 6 vezes 5 = 30 quilômetros.',
    },
    {
      tema: 'Pior caso com as gavetas',
      aula: 10,
      treino: { nivel: 'intermediario', jogo: 19, caso: 'mo.construtor.gavetas.intermediate.3' },
      pontos: 5,
      enunciado:
        'Qual é o menor número de crianças de um grupo para ter certeza de que pelo menos 3 delas nasceram no mesmo dia da semana?',
      figura: {
        desenho: 'coe-semana',
        titulo: 'Os dias da semana',
        descricao:
          'Sete gavetas vazias, uma para cada dia da semana, de domingo a sábado. Embaixo, um grupo de crianças, com reticências e um ponto de interrogação.',
        valores: { dias: ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'] },
      },
      alternativas: ['15', '3', '21', '14', '8'],
      certa: 0,
      porques: {
        1: 'Com 3 crianças, cada uma pode ter nascido num dia diferente.',
        2: 'Com 21 dá certo, mas dá para garantir com menos.',
        3: 'Com 14, pode haver exatamente 2 crianças em cada dia.',
        4: 'Com 8, só dá para garantir 2 no mesmo dia.',
      },
      comoPensar:
        'No pior caso as crianças se espalham pelos dias: 2 em cada um dos 7 dias são 14, sem 3 no mesmo dia. A 15ª criança cai num dia que já tem 2.',
    },
    {
      tema: 'O que não muda na troca',
      aula: 9,
      treino: { nivel: 'avancado', jogo: 23, caso: 'mo.construtor.porcentagem.advanced.1' },
      pontos: 5,
      enunciado:
        'Na lousa estão os números de 1 a 12. Helena apaga dois números e escreve a soma deles. Ela repete isso até sobrar um número só. Que número sobra?',
      figura: {
        desenho: 'coe-lousa',
        titulo: 'A lousa',
        descricao:
          'Uma lousa com os números de 1 a 12, em duas linhas. Como exemplo de uma vez, o 3 e o 8 estão riscados e o 11 está escrito no fim.',
        valores: { ate: 12, exemplo: [3, 8] },
      },
      alternativas: ['144', '13', '78', '12', '66'],
      certa: 2,
      porques: {
        0: 'Fez 12 vezes 12. Some os números da lousa.',
        1: 'Somou só o 1 e o 12.',
        3: '12 é quantos números havia no começo.',
        4: 'Esqueceu o 12: 66 é a soma de 1 a 11.',
      },
      comoPensar:
        'Trocar dois números pela soma deles não muda a soma da lousa. No fim sobra a soma de 1 a 12: são 6 pares que dão 13 (1 + 12, 2 + 11, …), e 6 vezes 13 é 78.',
    },
    {
      tema: 'Código com pistas',
      aula: 40,
      treino: { nivel: 'avancado', jogo: 18, caso: 'mo.construtor.decimal.advanced.2' },
      pontos: 5,
      enunciado:
        'O cadeado abre com um código de 3 algarismos diferentes. Use as pistas do quadro. Qual é o código?',
      figura: {
        desenho: 'coe-cadeado',
        titulo: 'O cadeado e as pistas',
        descricao:
          'Um cadeado com três rodinhas. Ao lado, quatro tentativas com pistas: 742, 1 certo no lugar certo; 326, nenhum certo; 921, 2 certos nos lugares errados; 148, 1 certo no lugar errado.',
        valores: {
          tentativas: [
            [7, 4, 2],
            [3, 2, 6],
            [9, 2, 1],
            [1, 4, 8],
          ],
          pistas: [
            '1 certo, no lugar certo',
            'nenhum certo',
            '2 certos, nos lugares errados',
            '1 certo, no lugar errado',
          ],
        },
      },
      alternativas: ['917', '791', '179', '729', '719'],
      certa: 4,
      porques: {
        0: 'Na pista 921, o 9 está no lugar errado: ele não vai na frente.',
        1: 'Na pista 921, o 1 está no lugar errado: ele não fica no fim.',
        2: 'Na pista 148, o 1 está no lugar errado: ele não vai na frente.',
        3: 'A pista 326 diz que o 2 não está no código.',
      },
      comoPensar:
        '326: nenhum certo, então 3, 2 e 6 saem. 921: o 9 e o 1 estão no código, fora do lugar. 148: só o 1 está certo, e não na frente; 4 e 8 saem. O 1 fica no meio. 742: o 7 está certo e no lugar, na frente. O 9 fica no fim: 719.',
    },
    {
      tema: 'Da planificação ao sólido',
      aula: 34,
      treino: { nivel: 'basico', jogo: 38, caso: 'mo.construtor.jogo.basic.38#2' },
      pontos: 5,
      enunciado:
        'Recortando e dobrando esta planificação, de um quadrado e 4 triângulos iguais, monta-se uma pirâmide. Quantas arestas tem a pirâmide?',
      figura: {
        desenho: 'coe-planificacao',
        titulo: 'A planificação da pirâmide',
        descricao:
          'Um quadrado no meio, com um triângulo igual encostado em cada um dos 4 lados. Os lados do quadrado estão tracejados: é ali que se dobra.',
        valores: { lados: 4 },
      },
      alternativas: ['4', '8', '16', '12', '5'],
      certa: 1,
      porques: {
        0: 'Contou só as arestas da base.',
        2: 'Contou os lados de todas as peças. Ao montar, cada aresta junta dois lados.',
        3: '12 são as arestas do cubo.',
        4: '5 são os vértices, as pontas da pirâmide.',
      },
      comoPensar:
        'As peças têm 4 + 3 + 3 + 3 + 3 = 16 lados. Ao montar, os lados se juntam de dois em dois: 16 ÷ 2 = 8 arestas. Confira: 4 na base e 4 subindo até a ponta.',
    },
    {
      tema: 'Padrão que cresce, de trás para frente',
      aula: 12,
      treino: { nivel: 'intermediario', jogo: 16, caso: 'mo.construtor.ciclo.intermediate.2' },
      pontos: 5,
      enunciado:
        'Cada figura é a borda de um quadrado de quadradinhos: a 1ª tem 8, a 2ª tem 12, a 3ª tem 16. Qual figura tem 100 quadradinhos?',
      figura: {
        desenho: 'coe-bordas',
        titulo: 'As bordas de quadradinhos',
        descricao:
          'Três figuras: bordas de quadrado feitas de quadradinhos, com 3, 4 e 5 quadradinhos de lado (a 1ª, a 2ª e a 3ª). Depois, reticências e a pergunta: 100 quadradinhos, qual figura?',
        valores: { mostra: 3, legenda: '100 quadradinhos: qual figura?' },
      },
      alternativas: ['23ª figura', '26ª figura', '8ª figura', '24ª figura', '25ª figura'],
      certa: 3,
      porques: {
        0: '23 são os passos depois da 1ª figura. Falta contar a 1ª.',
        1: '26 é o lado da borda com 100 quadradinhos, não o número da figura.',
        2: 'Pensou num quadrado cheio de 10 por 10. A figura é só a borda.',
        4: 'Dividiu 100 por 4. A 1ª figura já começa com 8.',
      },
      comoPensar:
        'De uma figura para a seguinte entram 4 quadradinhos. De 8 até 100 faltam 92, que são 23 passos de 4. A 1ª figura e mais 23 passos: a 24ª.',
    },
    {
      tema: 'O menor caminho com obstáculos',
      aula: 29,
      treino: { nivel: 'avancado', jogo: 11, caso: 'laboratorio.l07.restricoes' },
      pontos: 5,
      enunciado:
        'O robô anda de casa em casa, para cima, para baixo ou para os lados, sem entrar nas pedras. Qual é o menor número de passos da saída à chegada?',
      figura: {
        desenho: 'coe-labirinto',
        titulo: 'O robô e as pedras',
        descricao:
          'Uma malha de 7 colunas e 5 linhas. O robô está no canto de baixo à esquerda e a bandeira de chegada no canto de baixo à direita. Pedras formam paredes: uma coluna de 4 pedras ao lado da chegada, aberta só na linha de cima, e outras pedras no meio.',
        valores: {
          colunas: 7,
          linhas: 5,
          pedras: [
            [2, 1],
            [2, 2],
            [2, 3],
            [5, 1],
            [5, 2],
            [5, 3],
            [5, 4],
            [4, 2],
            [3, 2],
          ],
          saida: [0, 4],
          chegada: [6, 4],
        },
      },
      alternativas: ['14', '6', '15', '13', '10'],
      certa: 0,
      porques: {
        1: 'Andou em linha reta, por cima das pedras.',
        2: 'Contou as casas do caminho com a de saída. Passos são as mudanças de casa.',
        3: 'Esqueceu o último passo, até a casa da chegada.',
        4: 'Parou no canto de cima. Ainda falta descer até a chegada.',
      },
      comoPensar:
        'A parede ao lado da chegada só se abre em cima. Até essa abertura são pelo menos 9 passos; de lá, 1 para o lado e 4 para baixo. Total: 14, e não dá para fazer com menos.',
    },
    {
      tema: 'O contrário de “todas”',
      aula: 40,
      treino: { nivel: 'avancado', jogo: 25, caso: 'mo.construtor.logica.advanced.1' },
      pontos: 5,
      enunciado:
        'Na loja, a placa diz: “Todas as caixas azuis têm um brinquedo.” Zappy descobriu que a placa está errada. O que dá para ter certeza?',
      figura: {
        desenho: 'cano-placa',
        titulo: 'A placa da loja',
        descricao:
          'Uma placa: todas as caixas azuis têm um brinquedo. Embaixo, seis caixas fechadas: quatro azuis e duas vermelhas. A legenda diz: a placa está errada.',
        valores: {
          linhas: ['Todas as caixas azuis', 'têm um brinquedo.'],
          azuis: 4,
          vermelhas: 2,
          legenda: 'a placa está errada',
        },
      },
      alternativas: [
        'Nenhuma caixa azul tem brinquedo',
        'Só uma caixa azul está sem brinquedo',
        'Pelo menos uma caixa azul está sem brinquedo',
        'As caixas vermelhas têm brinquedo',
        'Toda caixa com brinquedo é azul',
      ],
      certa: 2,
      porques: {
        0: 'Para a placa errar, basta uma caixa azul sem brinquedo. As outras podem ter.',
        1: 'Pode ser uma, duas ou mais. Só dá para garantir que existe alguma.',
        3: 'A placa só fala das azuis. Sobre as vermelhas, não dá para saber.',
        4: 'Essa frase é a da placa virada ao contrário. Ela diz outra coisa.',
      },
      comoPensar:
        'A placa promete um brinquedo em todas as azuis. Ela só erra se alguma azul não tiver. Pode ser uma ou mais: “pelo menos uma está sem brinquedo” é a única frase garantida.',
    },
  ],
}
