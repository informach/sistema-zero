import type { ProvaDoInventor } from './tipos'

/**
 * Canguru E do Inventor (versão 2, 6º ano): 24 questões autorais em 3 blocos de 8 (3, 4 e 5
 * pontos), do mais fácil ao mais difícil, todas com figura e correção que começa pelo caso. A
 * criança não vê pontos nem desconto; ficam no relatório. Os temas que a 1ª fase já cobre voltam
 * com outros números, contextos e perguntas. A certa aparece 5 vezes em A, B, C e E e 4 vezes em D.
 */
export const CANGURU_E: ProvaDoInventor = {
  arquivo: 'canguru-e',
  titulo: 'Canguru E',
  pausas: [8, 16],
  questoes: [
    // 1–8 · 3 pontos
    {
      tema: 'Frações na reta numérica',
      aula: 21,
      pontos: 3,
      enunciado:
        'Na reta, cada inteiro está dividido em 4 partes iguais. O ponto P fica 3 marcas depois do 1. Que número P marca?',
      figura: {
        desenho: 'ine-reta',
        titulo: 'O ponto P na reta',
        descricao:
          'Uma reta numérica de 0 a 2. Entre 0 e 1 e entre 1 e 2 há 3 tracinhos, que dividem cada inteiro em 4 partes iguais. O ponto P está no 3º tracinho depois do 1.',
        valores: { partes: 4, ate: 2, depois: 3, rotulo: 'P' },
      },
      alternativas: ['7/8', '3/4', '7/4', '7/5', '4/7'],
      certa: 2,
      porques: {
        0: 'Dividiu de 0 a 2 em 8 partes. O inteiro vai de 0 a 1: cada parte é 1/4.',
        1: 'Contou só as marcas depois do 1. Falta o inteiro que vai de 0 a 1.',
        3: 'Contou 5 tracinhos de 0 a 1, com as pontas. São 4 espaços: cada um vale 1/4.',
        4: 'Trocou as posições: são 7 partes andadas, cada uma de 1/4.',
      },
      comoPensar:
        'Cada inteiro tem 4 partes, então cada parte vale 1/4. Do 0 ao 1 são 4 quartos; mais 3 marcas depois do 1 dão 7 quartos: 7/4, que é 1 inteiro e 3/4.',
    },
    {
      tema: 'Troco com decimais',
      aula: 23,
      pontos: 3,
      enunciado:
        'Léo comprou um caderno de R$ 12,75 e uma caneta de R$ 3,60. Pagou com uma nota de R$ 20. Quanto recebeu de troco?',
      figura: {
        desenho: 'ine-troco',
        titulo: 'A compra e a nota',
        descricao:
          'Duas etiquetas: caderno, R$ 12,75, e caneta, R$ 3,60. Ao lado, uma nota de 20 reais e a pergunta: troco?',
        valores: {
          itens: ['caderno', 'caneta'],
          precos: ['R$ 12,75', 'R$ 3,60'],
          nota: 20,
          pergunta: 'troco: ?',
        },
      },
      alternativas: ['R$ 3,65', 'R$ 4,65', 'R$ 16,35', 'R$ 7,25', 'R$ 4,35'],
      certa: 0,
      porques: {
        1: 'Somou 75 e 60 centavos e esqueceu o vai-um: dão 1 real e 35 centavos.',
        2: 'R$ 16,35 é o que ele gastou. O troco é o que volta da nota.',
        3: 'Fez o troco só do caderno. Falta pagar a caneta.',
        4: 'Tirou 16 de 20 e copiou os 35 centavos. Os centavos também saem da nota.',
      },
      comoPensar:
        'Some por partes: 12 + 3 = 15 reais e 75 + 60 = 135 centavos, que são 1 real e 35 centavos. A compra deu R$ 16,35. De 16,35 até 17 faltam 65 centavos; de 17 até 20, mais 3 reais. Troco: R$ 3,65.',
    },
    {
      tema: 'Porcentagem de 10% em 10%',
      aula: 3,
      pontos: 3,
      enunciado:
        'Uma escola tem 240 alunos, e 35% deles vão a pé para a aula. Quantos alunos vão a pé?',
      figura: {
        desenho: 'ine-porcentagem',
        titulo: 'Os 240 alunos em 10 partes',
        descricao:
          'Uma barra com os 240 alunos, dividida em 10 partes iguais. Três partes e meia estão pintadas: 35% vão a pé.',
        valores: { total: 240, porcento: 35, pergunta: 'a pé: ?' },
      },
      alternativas: ['72', '156', '35', '84', '96'],
      certa: 3,
      porques: {
        0: '72 são 30%. Faltam os 5%, que são a metade de 10%: 12 alunos.',
        1: '156 são os alunos que não vão a pé.',
        2: '35% não são 35 alunos: são 35 de cada 100.',
        4: 'Usou 10% no lugar dos 5%. 5% é a metade de 10%: 12 alunos.',
      },
      comoPensar:
        '10% de 240 é 24. 30% é três vezes isso: 72. 5% é a metade de 10%: 12. Então 35% são 72 + 12 = 84 alunos.',
      simbolos: '240 × 0,35 = 84',
    },
    {
      tema: 'Intervalo de dias no calendário',
      aula: 31,
      pontos: 3,
      enunciado:
        'A feira de ciências vai de 27 de abril a 5 de maio, contando o primeiro e o último dia. Quantos dias dura a feira?',
      figura: {
        desenho: 'ine-feira',
        titulo: 'O começo e o fim da feira',
        descricao:
          'Duas folhas de calendário: 27 de abril, quando a feira começa, e 5 de maio, quando termina.',
        valores: {
          meses: ['abril', 'maio'],
          dias: [27, 5],
          pergunta: 'contando os dois dias: quantos dias?',
        },
      },
      alternativas: ['8', '9', '10', '22', '4'],
      certa: 1,
      porques: {
        0: 'Contou os saltos de um dia para o outro. Contando o primeiro e o último dia, entra mais um.',
        2: 'Contou abril com 31 dias. Abril tem 30.',
        3: 'Fez 27 − 5. Os dias passam de um mês para o outro.',
        4: '4 são só os dias de abril. Faltam os de maio.',
      },
      comoPensar:
        'Abril tem 30 dias. Em abril: 27, 28, 29 e 30, são 4 dias. Em maio: 1, 2, 3, 4 e 5, são 5 dias. A feira dura 4 + 5 = 9 dias.',
    },
    {
      tema: 'Simetria em relação a um eixo',
      aula: 10,
      pontos: 3,
      enunciado:
        'Na malha, a casinha é simétrica em relação à reta vertical tracejada, que passa pelo 5. Seu canto P está em (2, 4). Onde fica o canto correspondente?',
      figura: {
        desenho: 'ine-espelho',
        titulo: 'A metade da casinha',
        descricao:
          'Uma malha de 0 a 10 na horizontal e de 0 a 6 na vertical, com uma reta tracejada passando pelo 5. Só a metade esquerda da casinha está desenhada, com o canto P em (2, 4).',
        valores: {
          eixo: 5,
          metade: [
            [5, 1],
            [2, 1],
            [2, 4],
            [5, 6],
          ],
          ponto: [2, 4],
          rotulo: 'P',
        },
      },
      alternativas: ['(7, 4)', '(5, 4)', '(11, 4)', '(10, 4)', '(8, 4)'],
      certa: 4,
      porques: {
        0: 'Somou 5 ao 2. O canto fica tão longe da reta quanto P, do outro lado.',
        1: '(5, 4) está em cima da reta. O canto fica do outro lado dela.',
        2: 'P está a 3 da reta; o canto também fica a 3 dela, não a 6.',
        3: 'Dobrou o 5. P não está no 0: está no 2, a 3 da reta.',
      },
      comoPensar:
        'P está no 2, a 3 casas da reta, que passa pelo 5. O canto correspondente fica a 3 casas do outro lado: 5 + 3 = 8. A altura não muda: (8, 4).',
    },
    {
      tema: 'Da vista de cima à vista de frente',
      aula: 13,
      pontos: 3,
      enunciado:
        'Na vista de cima, cada número diz quantos cubos há naquela pilha. Quantos quadrados aparecem na vista de frente da montagem?',
      figura: {
        desenho: 'ine-alturas',
        titulo: 'A vista de cima com as alturas',
        descricao:
          'Vista de cima com 3 colunas e 2 fileiras. Na fileira de trás, as pilhas têm 1, 4 e 2 cubos. Na fileira da frente, 3, 1 e 1. Uma seta mostra de onde se olha de frente.',
        valores: { tras: [1, 4, 2], frente: [3, 1, 1] },
      },
      alternativas: ['12', '9', '5', '7', '3'],
      certa: 1,
      porques: {
        0: '12 são todos os cubos. De frente, uma pilha alta esconde a que está atrás dela.',
        2: 'Olhou só a fileira da frente. A de trás aparece onde é mais alta.',
        3: 'Olhou só a fileira de trás. A da frente aparece onde é mais alta.',
        4: 'Contou um quadrado por coluna. Cada coluna mostra a altura da sua pilha mais alta.',
      },
      comoPensar:
        'De frente, cada coluna mostra a sua pilha mais alta. 1ª coluna: 1 atrás e 3 na frente, aparecem 3. 2ª: 4 e 1, aparecem 4. 3ª: 2 e 1, aparecem 2. Total: 3 + 4 + 2 = 9.',
    },
    {
      tema: 'Padrão de palitos',
      aula: 9,
      pontos: 3,
      enunciado:
        'Com palitos, Teo forma quadrados em fila: 1 quadrado usa 4 palitos, 2 usam 7, e 3 usam 10. Quantos palitos são necessários para 20 quadrados?',
      figura: {
        desenho: 'ine-palitos',
        titulo: 'Quadrados de palitos em fila',
        descricao:
          'Três figuras de palitos: 1 quadrado com 4 palitos, 2 quadrados em fila com 7 e 3 quadrados em fila com 10.',
        valores: { palitos: [4, 7, 10], pergunta: '20 quadrados: ?' },
      },
      alternativas: ['80', '64', '70', '61', '40'],
      certa: 3,
      porques: {
        0: 'Contou 4 palitos para cada quadrado. Quadrados vizinhos dividem um palito.',
        1: 'Contou o primeiro quadrado duas vezes: com 4 + 3 × 20, são 21 quadrados.',
        2: 'Juntou 10 figuras de 2 quadrados, mas onde elas se encostam o palito é um só.',
        4: '40 são só os palitos deitados. Faltam os 21 em pé.',
      },
      comoPensar:
        'Na tabela: 1 → 4, 2 → 7, 3 → 10. Cada quadrado novo pede mais 3 palitos. Comece com o palito em pé da ponta e some 3 por quadrado: 1 + 3 × 20 = 61. Conferindo com 3 quadrados: 1 + 9 = 10.',
      simbolos: 'n quadrados: 3 × n + 1 palitos; 3 × 20 + 1 = 61',
    },
    {
      tema: 'Ler um gráfico de colunas com escala',
      aula: 1,
      pontos: 3,
      enunciado:
        'O gráfico mostra os pontos de quatro times numa gincana. Quantos pontos o time Azul fez a mais que o time Verde?',
      figura: {
        desenho: 'ine-colunas',
        titulo: 'Os pontos da gincana',
        descricao:
          'Gráfico de colunas dos times Azul, Verde, Amarelo e Roxo. O eixo tem os números 0, 8, 16, 24 e 32, com uma linha a cada 4 pontos. Azul chega a 28, Verde a 16, Amarelo a 20 e Roxo a 24.',
        valores: {
          nomes: ['Azul', 'Verde', 'Amarelo', 'Roxo'],
          pontos: [28, 16, 20, 24],
          cores: ['azul', 'verde', 'amarela', 'roxa'],
          passo: 4,
          rotulo: 8,
          ate: 32,
          legenda: 'pontos',
        },
      },
      alternativas: ['12', '3', '44', '8', '28'],
      certa: 0,
      porques: {
        1: 'Contou as linhas da grade. Cada linha vale 4 pontos.',
        2: 'Somou os dois times. A pergunta é quanto um fez a mais.',
        3: 'Leu o Azul como 24, o número logo abaixo. Ele para no meio entre 24 e 32.',
        4: '28 são os pontos do Azul. Falta tirar os do Verde.',
      },
      comoPensar:
        'Os números vão de 8 em 8 e cada linha vale 4. O Azul para no meio entre 24 e 32: 28. O Verde para no 16. A diferença é 28 − 16 = 12.',
    },
    // 9–16 · 4 pontos
    {
      tema: 'Área por decomposição',
      aula: 26,
      pontos: 4,
      enunciado:
        'O piso é um retângulo de 10 m por 8 m sem um canto de 4 m por 3 m. Qual é a área do piso?',
      figura: {
        desenho: 'ine-recorte',
        titulo: 'O piso em forma de L',
        descricao:
          'Um retângulo de 10 metros de largura por 8 de altura, sem o canto de cima à direita, que mede 4 metros por 3. O canto recortado aparece tracejado.',
        valores: { largura: 10, altura: 8, corte: [4, 3] },
      },
      alternativas: ['80 m²', '36 m²', '60 m²', '92 m²', '68 m²'],
      certa: 4,
      porques: {
        0: 'É a área do retângulo inteiro. O canto recortado não faz parte do piso.',
        1: '36 m é o contorno, o perímetro. A área conta os quadrados de 1 m² de dentro.',
        2: 'Na parte da direita, usou 3 m de altura. Ela tem 8 − 3 = 5 m.',
        3: 'Somou o canto em vez de tirar.',
      },
      comoPensar:
        'Corte o piso em dois retângulos. O da esquerda tem 6 m por 8 m: 48 m². O da direita tem 4 m por 5 m: 20 m². Juntos: 68 m². Conferindo: o retângulo inteiro tem 80 m², e 80 − 12 = 68.',
    },
    {
      tema: 'Ângulos do triângulo com dois lados iguais',
      aula: 11,
      pontos: 4,
      enunciado:
        'Um triângulo tem dois lados iguais. O ângulo entre esses dois lados mede 40°. Quanto mede cada um dos outros dois ângulos?',
      figura: {
        desenho: 'ine-isosceles',
        titulo: 'O triângulo com dois lados iguais',
        descricao:
          'Um triângulo com os dois lados de cima marcados como iguais. O ângulo de cima, entre eles, mede 40°. Os dois ângulos de baixo têm um ponto de interrogação.',
        valores: { angulo: 40 },
      },
      alternativas: ['140°', '60°', '70°', '40°', '100°'],
      certa: 2,
      porques: {
        0: '140° é a soma dos dois. Eles são iguais: cada um tem a metade.',
        1: '60° é o ângulo do triângulo com os três lados iguais. Aqui um ângulo tem 40°.',
        3: 'O 40° fica entre os lados iguais. Os outros dois são iguais entre si, não a ele.',
        4: 'Pôs 40° em mais um canto: 180 − 80 = 100. O 40° aparece uma vez só.',
      },
      comoPensar:
        'Os três ângulos somam 180°. Tirando os 40°, sobram 140° para os dois ângulos de baixo, que são iguais: 70° cada. Conferindo: 40 + 70 + 70 = 180.',
    },
    {
      tema: 'Restos e ciclos num colar',
      aula: 5,
      pontos: 4,
      enunciado:
        'Um colar segue a ordem azul, azul, vermelha, amarela, verde, e repete. Quantas contas azuis há entre as 83 primeiras?',
      figura: {
        desenho: 'ine-colar',
        titulo: 'O começo do colar',
        descricao:
          'As 10 primeiras contas do colar: azul, azul, vermelha, amarela, verde, e de novo azul, azul, vermelha, amarela, verde. Uma chave marca uma volta de 5 contas.',
        valores: {
          ordem: ['azul', 'azul', 'vermelha', 'amarela', 'verde'],
          mostradas: 10,
          pergunta: 'azuis nas 83 primeiras: ?',
        },
      },
      alternativas: ['34', '32', '16', '18', '49'],
      certa: 0,
      porques: {
        1: 'Contou as 16 voltas inteiras e esqueceu as 3 contas que sobram: duas são azuis.',
        2: 'Contou uma azul por volta. Cada volta tem duas.',
        3: 'Contou uma azul por volta e as duas que sobram. Cada volta tem duas azuis.',
        4: '49 são as contas que não são azuis.',
      },
      comoPensar:
        'Cada volta tem 5 contas, e 2 são azuis. 83 contas são 16 voltas inteiras (80 contas), e sobram 3: azul, azul, vermelha. Azuis: 16 × 2 + 2 = 34.',
      simbolos: '83 = 16 × 5 + 3',
    },
    {
      tema: 'Árvore de escolhas',
      aula: 14,
      pontos: 4,
      enunciado:
        'Uma bandeira tem 3 listras. Há 4 cores, e duas listras vizinhas não podem ter a mesma cor. Quantas bandeiras diferentes dá para pintar?',
      figura: {
        desenho: 'ine-bandeira',
        titulo: 'A bandeira para pintar',
        descricao:
          'Uma bandeira com 3 listras em branco, lado a lado. Ao lado, 4 cores: azul, amarela, verde e vermelha. Listras vizinhas têm cores diferentes.',
        valores: { listras: 3, cores: ['azul', 'amarela', 'verde', 'vermelha'] },
      },
      alternativas: ['64', '24', '12', '36', '10'],
      certa: 3,
      porques: {
        0: '64 conta também bandeiras com listras vizinhas da mesma cor.',
        1: 'Usou três cores diferentes. A 1ª e a 3ª podem ser iguais: não são vizinhas.',
        2: 'Pintou só duas listras. Falta a terceira.',
        4: 'Somou 4 + 3 + 3. Cada escolha se abre para todas as próximas: multiplica.',
      },
      comoPensar:
        'Faça a árvore. A 1ª listra tem 4 cores. Para cada uma, a do meio tem 3 (não repete a vizinha). Para cada uma dessas, a 3ª tem 3 (só não repete a do meio). 4 × 3 × 3 = 36.',
    },
    {
      tema: 'Duas balanças em equilíbrio',
      aula: 8,
      pontos: 4,
      enunciado:
        'Na balança 1, duas bolas e um cubo equilibram 48 g. Na balança 2, uma bola equilibra um cubo e mais 6 g. Quanto pesa uma bola?',
      figura: {
        desenho: 'ine-balancas',
        titulo: 'As duas balanças',
        descricao:
          'Balança 1: duas bolas e um cubo de um lado, um peso de 48 gramas do outro. Balança 2: uma bola de um lado, um cubo e um peso de 6 gramas do outro.',
        valores: { peso: 48, extra: 6 },
      },
      alternativas: ['12 g', '18 g', '24 g', '20 g', '6 g'],
      certa: 1,
      porques: {
        0: '12 g é o peso do cubo.',
        2: 'Dividiu 48 g pelas duas bolas e esqueceu o cubo.',
        3: 'Trocou as duas bolas, mas contou os 6 g uma vez só. Cada bola leva 6 g.',
        4: '6 g é quanto a bola pesa a mais que o cubo.',
      },
      comoPensar:
        'Troque cada bola da balança 1 por um cubo e 6 g: ficam 3 cubos e 12 g, equilibrando 48 g. Então 3 cubos pesam 36 g, e cada cubo pesa 12 g. A bola pesa 12 + 6 = 18 g.',
    },
    {
      tema: 'Média de dois grupos',
      aula: 20,
      pontos: 4,
      enunciado:
        'Na gincana, os 10 alunos do 6º A fizeram, em média, 6 pontos. Os 20 do 6º B fizeram, em média, 9. Qual é a média dos 30 alunos?',
      figura: {
        desenho: 'ine-turmas',
        titulo: 'As duas turmas',
        descricao:
          'Dois quadros. 6º A: 10 alunos, média de 6 pontos. 6º B: 20 alunos, média de 9 pontos.',
        valores: {
          turmas: ['6º A', '6º B'],
          alunos: [10, 20],
          medias: [6, 9],
          pergunta: 'média dos 30: ?',
        },
      },
      alternativas: ['7,5', '15', '7', '240', '8'],
      certa: 4,
      porques: {
        0: '7,5 é a média das duas médias. O 6º B tem o dobro de alunos e pesa mais.',
        1: 'Somou as duas médias. A média de todos fica entre 6 e 9.',
        2: 'Trocou as turmas: são os 20 alunos que fizeram 9 em média.',
        3: '240 é o total de pontos. Falta dividir pelos 30 alunos.',
      },
      comoPensar:
        'Ache os totais. 10 alunos com média 6 fazem 60 pontos; 20 alunos com média 9 fazem 180. Juntos: 240 pontos para 30 alunos. 240 ÷ 30 = 8.',
    },
    {
      tema: 'Escala de uma planta',
      aula: 4,
      pontos: 4,
      enunciado:
        'Na planta, cada 2 cm valem 1 m. O quarto mede 8 cm por 6 cm na planta. Qual é a área do quarto de verdade?',
      figura: {
        desenho: 'ine-planta',
        titulo: 'A planta do quarto',
        descricao:
          'A planta de um quarto retangular de 8 centímetros por 6 centímetros. Ao lado, a escala: 2 centímetros valem 1 metro.',
        valores: { largura: 8, altura: 6, escalaCm: 2, escalaM: 1, pergunta: 'área real: ?' },
      },
      alternativas: ['48 m²', '24 m²', '12 m²', '96 m²', '14 m²'],
      certa: 2,
      porques: {
        0: 'Usou as medidas da planta. Primeiro, passe cada lado para metros.',
        1: 'Dividiu a área por 2 uma vez só. Os dois lados ficam pela metade.',
        3: 'Multiplicou por 2. Na escala, 2 cm viram 1 m: o lado de verdade é a metade do número.',
        4: '14 m é o contorno do quarto. A área multiplica os lados.',
      },
      comoPensar: '8 cm na planta são 4 m; 6 cm são 3 m. O quarto tem 4 m por 3 m: 4 × 3 = 12 m².',
    },
    {
      tema: 'Chance com dois dados',
      aula: 16,
      pontos: 4,
      enunciado: 'Rafa lança dois dados comuns e soma os pontos. Qual é a chance de a soma dar 10?',
      figura: {
        desenho: 'ine-dados',
        titulo: 'Os dois dados',
        descricao: 'Dois dados comuns, de 1 a 6, ainda sem resultado, e a soma pedida: 10.',
        valores: { soma: 10, pergunta: 'chance: ?' },
      },
      alternativas: ['1/12', '1/11', '1/18', '1/36', '3/11'],
      certa: 0,
      porques: {
        1: 'As somas de 2 a 12 não têm a mesma chance: o 7 sai de 6 jeitos, o 12 de um só.',
        2: 'Contou 4 e 6 e 6 e 4 como um caso só. Com dois dados, são casos diferentes.',
        3: 'Contou só o 5 e 5. A soma 10 sai de 3 jeitos.',
        4: 'Os 3 jeitos estão certos, mas são 36 resultados, não 11 somas.',
      },
      comoPensar:
        'Monte a tabela 6 por 6: são 36 resultados, todos com a mesma chance. Soma 10: 4 e 6, 5 e 5, 6 e 4. São 3 casos em 36, e 3 em 36 é o mesmo que 1 em 12: 1/12.',
    },
    // 17–24 · 5 pontos
    {
      tema: 'Garantir no pior caso',
      aula: 15,
      pontos: 5,
      enunciado:
        'Numa caixa fechada há 5 lápis vermelhos, 7 azuis e 9 verdes. Sem olhar, quantos é preciso tirar, no mínimo, para garantir um de cada cor?',
      figura: {
        desenho: 'ine-caixa',
        titulo: 'A caixa de lápis',
        descricao: 'Uma caixa fechada. Ao lado: 5 lápis vermelhos, 7 azuis e 9 verdes.',
        valores: {
          nomes: ['vermelhos', 'azuis', 'verdes'],
          cores: ['vermelha', 'azul', 'verde'],
          quantos: [5, 7, 9],
          pergunta: 'um de cada cor: ?',
        },
      },
      alternativas: ['3', '21', '10', '17', '13'],
      certa: 3,
      porques: {
        0: 'Com sorte, 3 bastam. Garantir é pensar no azar.',
        1: '21 garante, mas dá com menos.',
        2: 'Com 10, podem sair 9 verdes e 1 azul: falta o vermelho.',
        4: 'Pensou no azar com as cores menores. O pior é sair antes 9 verdes e 7 azuis.',
      },
      comoPensar:
        'No pior caso, saem primeiro as cores com mais lápis: 9 verdes e 7 azuis, 16 lápis sem nenhum vermelho. O próximo só pode ser vermelho. Com 17 está garantido.',
    },
    {
      tema: 'Verdade e mentira',
      aula: 17,
      pontos: 5,
      enunciado:
        'Na ilha, cada um sempre diz a verdade ou sempre mente. Duda diz: “Enzo mente”. Enzo diz: “Iara mente”. Iara diz: “Duda e Enzo mentem”. Quem diz a verdade?',
      figura: {
        desenho: 'ine-ilha',
        titulo: 'O que cada um diz',
        descricao:
          'Três moradores da ilha. Duda diz: Enzo mente. Enzo diz: Iara mente. Iara diz: Duda e Enzo mentem.',
        valores: {
          nomes: ['Duda', 'Enzo', 'Iara'],
          falas: ['Enzo mente.', 'Iara mente.', 'Duda e Enzo mentem.'],
        },
      },
      alternativas: ['Só a Duda', 'Só o Enzo', 'Só a Iara', 'A Duda e a Iara', 'Ninguém'],
      certa: 1,
      porques: {
        0: 'Se só a Duda dissesse a verdade, a Iara mentiria, e o Enzo, ao dizer “Iara mente”, diria a verdade.',
        2: 'Se só a Iara dissesse a verdade, o Enzo mentiria, e a Duda, ao dizer “Enzo mente”, diria a verdade.',
        3: 'A Iara diz que a Duda mente. As duas não podem dizer a verdade juntas.',
        4: 'Se todos mentissem, “Enzo mente” seria verdade, e a Duda não mentiria.',
      },
      comoPensar:
        'Teste a Duda. Se ela diz a verdade, o Enzo mente; então a Iara diz a verdade, mas a Iara diz que a Duda mente: não dá. Então a Duda mente, o Enzo diz a verdade e a Iara mente. Confira a Iara: não é verdade que Duda e Enzo mentem, então ela mente mesmo. Só o Enzo.',
    },
    {
      tema: 'O que não muda: o resto por 3',
      aula: 18,
      pontos: 5,
      enunciado:
        'Gabi tem uma folha. A cada vez, ela pega um pedaço e o corta em 4. Depois de alguns cortes, quantos pedaços ela pode ter?',
      figura: {
        desenho: 'ine-cortes',
        titulo: 'A folha cortada em 4',
        descricao:
          'Uma folha inteira. Depois de 1 corte, ela vira 4 pedaços. No 2º corte, um desses pedaços vira 4.',
        valores: { rotulos: ['começo', '1 corte', '2 cortes'] },
      },
      alternativas: ['45', '32', '33', '50', '40'],
      certa: 4,
      porques: {
        0: 'Cada corte tira 1 pedaço e põe 4: são 3 a mais, não 4.',
        1: 'Contou 4 pedaços por corte, mas o pedaço cortado deixa de existir.',
        2: 'Contou 3 por corte e esqueceu a folha do começo: os totais são 1, 4, 7, 10…',
        3: 'Os totais vão de 3 em 3 a partir de 1: 49 e depois 52. O 50 fica de fora.',
      },
      comoPensar:
        'Conte os primeiros: 1 pedaço, depois 4, 7, 10… Cada corte some com 1 pedaço e cria 4: são 3 a mais. Então o total, dividido por 3, sempre deixa resto 1. 40 é 39 + 1 e dá certo: 13 cortes. Os outros não deixam resto 1.',
      simbolos: 'pedaços = 1 + 3 × cortes; 40 = 1 + 3 × 13',
    },
    {
      tema: 'Quadrado mágico',
      aula: 27,
      pontos: 5,
      enunciado:
        'No quadrado mágico, cada linha, coluna e diagonal tem a mesma soma. Que número vai na casa da estrela?',
      figura: {
        desenho: 'ine-magico',
        titulo: 'O quadrado mágico',
        descricao:
          'Um quadrado 3 por 3. Na linha de cima: 17, uma casa vazia e 13. No centro: 11. No canto de baixo à direita: 5. A estrela está no meio da linha de baixo; as outras casas estão vazias.',
        valores: {
          casas: [
            [17, 0, 13],
            [0, 11, 0],
            [0, 0, 5],
          ],
          estrela: [2, 1],
        },
      },
      alternativas: ['3', '9', '19', '1', '22'],
      certa: 2,
      porques: {
        0: '3 é a casa vazia do meio da linha de cima. A estrela fica embaixo dela.',
        1: '9 é o canto de baixo à esquerda.',
        3: 'Usou a soma 15, a do quadrado com os números de 1 a 9. Aqui a diagonal dá 33.',
        4: 'Fez 33 − 11 e esqueceu a casa de cima da coluna.',
      },
      comoPensar:
        'A diagonal já está completa: 17 + 11 + 5 = 33. Na linha de cima, falta 33 − 17 − 13 = 3. Na coluna do meio, 3 + 11 + estrela = 33, então a estrela é 33 − 14 = 19.',
    },
    {
      tema: 'Contar códigos pela soma dos algarismos',
      aula: 19,
      pontos: 5,
      enunciado:
        'O cadeado tem 3 rodas, cada uma de 0 a 9. Lia só lembra que os três algarismos somam 6. Quantos códigos têm essa soma?',
      figura: {
        desenho: 'ine-cadeado',
        titulo: 'O cadeado de três rodas',
        descricao:
          'Um cadeado com 3 rodas de algarismos, cada uma de 0 a 9, todas com um ponto de interrogação. Embaixo: soma 6.',
        valores: { rodas: 3, soma: 6, faixa: '0 a 9' },
      },
      alternativas: ['28', '21', '7', '18', '10'],
      certa: 0,
      porques: {
        1: 'Deixou de fora os códigos que começam com 0, como 015. No cadeado eles valem.',
        2: 'Contou cada grupo de algarismos uma vez. 015 e 510 são códigos diferentes.',
        3: 'Contou só códigos com algarismos diferentes. 222 e 033 também somam 6.',
        4: 'Deixou de fora os códigos com algum zero, como 006 e 105.',
      },
      comoPensar:
        'Organize pelo 1º algarismo. Se é 0, os outros dois somam 6: 7 jeitos (06, 15, 24, 33, 42, 51, 60). Se é 1, somam 5: 6 jeitos. Depois vêm 5, 4, 3, 2 e 1 jeito. Total: 7 + 6 + 5 + 4 + 3 + 2 + 1 = 28.',
    },
    {
      tema: 'Montagem pelas três vistas (mínimo)',
      aula: 13,
      pontos: 5,
      enunciado:
        'As três vistas mostram uma montagem de cubos iguais. A vista de cima tem 6 quadrados. No mínimo, quantos cubos a montagem tem?',
      figura: {
        desenho: 'ine-vistas',
        titulo: 'As três vistas da montagem',
        descricao:
          'Vista de cima: 3 colunas e 2 fileiras, as 6 casas ocupadas. Vista de frente: colunas de 3, 2 e 3 cubos. Vista da direita: a fileira da frente com 2 cubos de altura e a de trás com 3.',
        valores: {
          cima: [
            [1, 1, 1],
            [1, 1, 1],
          ],
          frente: [3, 2, 3],
          direita: [2, 3],
        },
      },
      alternativas: ['14', '8', '16', '6', '11'],
      certa: 4,
      porques: {
        0: '14 é o máximo: o maior número de cubos que mostra as mesmas vistas.',
        1: '8 são os quadrados da vista de frente. Cada casa da vista de cima tem pelo menos um cubo.',
        2: 'Repetiu a vista de frente nas duas fileiras. A da frente só chega a 2 de altura.',
        3: '6 são as casas da vista de cima. A frente e o lado pedem pilhas mais altas.',
      },
      comoPensar:
        'Cada uma das 6 casas tem pelo menos 1 cubo. A fileira de trás precisa chegar a 3, e as colunas das pontas também: ponha 3 cubos atrás, nas duas pontas. A coluna do meio pede 2, e a fileira da frente também: ponha 2 na frente, no meio. O resto fica com 1: 3 + 3 + 2 + 1 + 1 + 1 = 11.',
    },
    {
      tema: 'Maior área com cerca fixa',
      aula: 32,
      pontos: 5,
      enunciado:
        'Com 20 m de cerca, Bruno cerca um canteiro retangular encostado num muro, que fecha um dos lados. Os lados medem metros inteiros. Qual é a maior área possível?',
      figura: {
        desenho: 'ine-muro',
        titulo: 'O canteiro junto ao muro',
        descricao:
          'Um canteiro retangular encostado num muro. Os outros três lados têm cerca: 20 metros ao todo.',
        valores: { cerca: 20, pergunta: 'maior área: ?' },
      },
      alternativas: ['48 m²', '50 m²', '25 m²', '100 m²', '42 m²'],
      certa: 1,
      porques: {
        0: '48 m² vem de 4 por 12 ou de 6 por 8, os vizinhos do maior na tabela.',
        2: 'Pôs cerca nos 4 lados. O muro fecha um deles.',
        3: 'Cercou só dois lados. A cerca faz três: os dois que saem do muro e o da frente.',
        4: 'Fez os três lados quase iguais: 7, 6 e 7. Aqui o melhor não é o quadrado.',
      },
      comoPensar:
        'Os dois lados que saem do muro são iguais; o da frente leva o resto da cerca. Tabela: 1 e 18 → 18; 2 e 16 → 32; 3 e 14 → 42; 4 e 12 → 48; 5 e 10 → 50; 6 e 8 → 48; 7 e 6 → 42. Depois do 5, a área só diminui. A maior é 50 m².',
    },
    {
      tema: 'Três caixas em barras',
      aula: 8,
      pontos: 5,
      enunciado:
        'Três caixas têm juntas 75 figurinhas. A segunda tem o dobro da primeira, e a terceira tem 5 a mais que a segunda. Quantas há na terceira?',
      figura: {
        desenho: 'ine-caixas',
        titulo: 'As três caixas em barras',
        descricao:
          'Três linhas de barras iguais: a 1ª caixa com 1 barra, a 2ª com 2 e a 3ª com 2 barras e mais um pedaço de 5. Uma chave junta as três: 75.',
        valores: { nomes: ['1ª', '2ª', '3ª'], partes: [1, 2, 2], extra: 5, total: 75 },
      },
      alternativas: ['14', '28', '33', '35', '25'],
      certa: 2,
      porques: {
        0: '14 é a primeira caixa.',
        1: '28 é a segunda caixa. A terceira tem 5 a mais.',
        3: 'Repartiu 75 em 5 barras sem tirar os 5 do pedaço a mais: cada barra vale 14, não 15.',
        4: 'Repartiu 75 em três partes iguais. As caixas são diferentes.',
      },
      comoPensar:
        'Nas barras, a 1ª caixa é 1 barra, a 2ª são 2 barras e a 3ª são 2 barras e mais 5. Tire os 5: sobram 70 para 5 barras iguais, 14 cada. A 3ª tem 14 + 14 + 5 = 33.',
    },
  ],
}
