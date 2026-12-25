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
      treino: { nivel: 'basico', jogo: 3, caso: 'mo.inventor.medidas-unidades.basic.3' },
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
      treino: { nivel: 'basico', jogo: 6, caso: 'mo.inventor.trocas-posicionais.basic.2' },
      pontos: 3,
      enunciado:
        'Dedé comprou um caderno de R$ 12,75 e uma caneta de R$ 3,60. Pagou com uma nota de R$ 20. Quanto recebeu de troco?',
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
      tema: 'Folha dobrada e furada',
      aula: 10,
      treino: { nivel: 'basico', jogo: 11, caso: 'padroes-1#5' },
      pontos: 3,
      enunciado:
        'Uma folha foi dobrada ao meio duas vezes. Depois, a folha dobrada levou 2 furos. Quantos furos aparecem quando a folha é aberta?',
      figura: {
        desenho: 'papel-dobrado',
        titulo: 'Dobrar, dobrar e furar',
        descricao:
          'Uma folha quadrada, dobrada ao meio e depois ao meio de novo. Na folha dobrada, 2 furos. Depois, a pergunta: ao abrir, quantos?',
        valores: { dobras: 2, furos: 2 },
      },
      alternativas: ['2', '4', '6', '8', '16'],
      certa: 3,
      porques: {
        0: 'Esses são os furos da folha dobrada. Embaixo dela há outras camadas, também furadas.',
        1: 'Abriu uma dobra só. A folha tem 2 dobras.',
        2: 'Somou 2 furos a cada dobra aberta. Ao abrir, os furos dobram: 2, 4, 8.',
        4: '16 furos pedem 3 dobras. A folha tem 2.',
      },
      comoPensar:
        'Abra uma dobra de cada vez. A dobra funciona como um espelho: cada furo aparece de novo do outro lado. Dobrada, a folha tem 2 furos. Aberta uma dobra, são 4. Aberta a outra, são 8. Confira pelas camadas: são 4 camadas com 2 furos cada, 4 × 2 = 8.',
    },
    {
      tema: 'Intervalo de dias no calendário',
      aula: 31,
      treino: { nivel: 'basico', jogo: 10, caso: 'mo.inventor.calendario.basic.2' },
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
      treino: { nivel: 'basico', jogo: 15, caso: 'mo.inventor.coordenadas.basic.4' },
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
      treino: { nivel: 'basico', jogo: 24, caso: 'mo.inventor.cubos.basic.3' },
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
      treino: { nivel: 'basico', jogo: 11, caso: 'padroes-1#4' },
      pontos: 3,
      enunciado:
        'Com palitos, Dedé forma quadrados em fila: 1 quadrado usa 4 palitos, 2 usam 7, e 3 usam 10. Quantos palitos são necessários para 20 quadrados?',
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
      treino: { nivel: 'basico', jogo: 23, caso: 'mo.inventor.dados.basic.1' },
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
      treino: { nivel: 'basico', jogo: 17, caso: 'mo.inventor.perimetro.basic.2' },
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
      tema: 'Encaixar duas peças iguais',
      aula: 12,
      treino: { nivel: 'basico', jogo: 17, caso: 'mo.inventor.perimetro.basic.2' },
      pontos: 4,
      enunciado:
        'Duas peças iguais à da figura se encaixam, sem buraco e sem sobrepor, e formam um retângulo. Quantos quadradinhos medem os lados dele?',
      figura: {
        desenho: 'cp-recorte',
        titulo: 'A peça',
        descricao:
          'Uma peça de 6 quadradinhos de comprimento e 4 de altura, sem um canto de 2 por 2, em cima, à direita.',
        valores: { colunas: 6, linhas: 4, corteColunas: 2, corteLinhas: 2 },
      },
      alternativas: ['12 por 4', '6 por 8', '10 por 4', '8 por 4', '20 por 2'],
      certa: 2,
      porques: {
        0: 'Pôs as peças lado a lado sem encaixar. Sobram dois buracos nos cantos.',
        1: 'Empilhou as peças sem encaixar. 6 por 8 tem 48 quadradinhos, e as duas peças têm 40.',
        3: '8 por 4 tem 32 quadradinhos. As duas peças juntas têm 40.',
        4: '20 por 2 tem 40 quadradinhos, mas a peça tem 4 de altura: não cabe.',
      },
      comoPensar:
        'Conte uma peça: 6 × 4 = 24, menos o canto de 2 × 2 = 4, são 20. As duas têm 40 quadradinhos. Gire uma delas meia volta: a parte mais comprida de uma entra no canto vazio da outra. A altura continua 4, e o comprimento é 6 + 4 = 10. Confira: 10 × 4 = 40.',
    },
    {
      tema: 'Restos e ciclos num colar',
      aula: 5,
      treino: { nivel: 'basico', jogo: 7, caso: 'mo.inventor.multiplicar-decompor.basic.2' },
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
      treino: { nivel: 'basico', jogo: 5, caso: 'mo.inventor.contagem.basic.1' },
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
      treino: { nivel: 'basico', jogo: 12, caso: 'mo.inventor.equacao.basic.4' },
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
      tema: 'Robô que repete a lista de ordens',
      aula: 28,
      treino: { nivel: 'basico', jogo: 16, caso: 'laboratorio.l07.giros#1' },
      pontos: 4,
      enunciado:
        'O robô segue as 3 ordens da lista e recomeça da primeira. Ele faz a lista inteira 7 vezes. Em que figura ele para?',
      figura: {
        desenho: 'robo-malha',
        titulo: 'O robô e a lista de ordens',
        descricao:
          'Uma malha de 5 colunas e 3 fileiras. O robô está na 3ª coluna da fileira de cima e olha para a direita. O sol está na 2ª coluna da fileira de cima. Na fileira do meio, a estrela está na 2ª coluna e a lua, na 4ª. Na de baixo, a nuvem está na 2ª coluna e a bola, na 3ª. Ordens: 1, anda 1 casa; 2, vira à direita; 3, anda 1 casa.',
        valores: {
          colunas: 5,
          linhas: 3,
          robo: [2, 0],
          olha: 'direita',
          formas: ['sol', 'lua', 'bola', 'nuvem', 'estrela'],
          casas: [
            [1, 0],
            [3, 1],
            [2, 2],
            [1, 2],
            [1, 1],
          ],
          comandos: ['anda 1 casa', 'vira à direita', 'anda 1 casa'],
          legenda: 'o robô olha para a direita',
        },
      },
      alternativas: ['sol', 'lua', 'bola', 'nuvem', 'estrela'],
      certa: 4,
      porques: {
        0: 'O sol é uma casa por onde ele passa no meio da 8ª lista. Ele para antes, no fim da 7ª.',
        1: 'Na lua ele está depois da 1ª lista, e de novo depois da 5ª. Faltam 2 listas.',
        2: 'Na bola ele está depois da 2ª lista, e de novo depois da 6ª. Falta mais uma.',
        3: 'Parou no meio da 7ª lista. Depois da nuvem, ele ainda vira e anda mais 1 casa.',
      },
      comoPensar:
        'Siga a lista e anote onde o robô para. Depois da 1ª vez, ele está na lua, olhando para baixo. Depois da 2ª, na bola, olhando para a esquerda. Depois da 3ª, na estrela, olhando para cima. Depois da 4ª, está de novo no começo, olhando para a direita. A cada 4 listas, tudo recomeça. 7 listas são 4 e mais 3: valem o mesmo que 3. Ele para na estrela.',
      simbolos: '7 = 1 × 4 + 3',
    },
    {
      tema: 'Escala de uma planta',
      aula: 4,
      treino: { nivel: 'intermediario', jogo: 17, caso: 'medidas-4#6' },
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
      tema: 'O cubo que tomba',
      aula: 13,
      treino: { nivel: 'basico', jogo: 25, caso: 'mo.inventor.oficina-pecas.basic#1' },
      pontos: 4,
      enunciado:
        'A planificação vira um cubo, com a face A no chão. O cubo tomba 10 vezes, sempre para o mesmo lado. Que face fica no chão no fim?',
      figura: {
        desenho: 'cop-planificacao',
        titulo: 'A planificação do cubo',
        descricao:
          'Seis quadrados em cruz. Na fileira do meio, da esquerda para a direita: A, B, C e D. O E está em cima do B, e o F está embaixo do B.',
        valores: {
          casas: [
            [1, 0],
            [0, 1],
            [1, 1],
            [2, 1],
            [3, 1],
            [1, 2],
          ],
          numeros: ['E', 'A', 'B', 'C', 'D', 'F'],
          legenda: 'dobre nas linhas e feche o cubo',
        },
      },
      alternativas: ['C', 'A', 'B', 'D', 'E'],
      certa: 0,
      porques: {
        1: 'A face A volta ao chão a cada 4 tombos: 4, 8, 12. O 10 não está nessa lista.',
        2: 'B é vizinha da A no cubo. As vizinhas só vão ao chão com número ímpar de tombos.',
        3: 'D encosta na A quando o cubo fecha. Ela só pode ir ao chão com 9 ou 11 tombos, não com 10.',
        4: 'E também é vizinha da A quando o cubo fecha. Com 10 tombos, o chão não é uma vizinha.',
      },
      comoPensar:
        'Na fila A, B, C, D, a face oposta à A é a C: há uma face entre elas. Quando o cubo tomba para o mesmo lado, o chão é uma vizinha, depois a oposta, depois outra vizinha, e então a A de novo: um ciclo de 4. 10 tombos são 2 voltas de 4 e mais 2. Dois tombos depois da A, o chão é a C.',
      simbolos: '10 = 2 × 4 + 2',
    },
    // 17–24 · 5 pontos
    {
      tema: 'Garantir no pior caso',
      aula: 15,
      treino: { nivel: 'basico', jogo: 9, caso: 'mo.inventor.gavetas.basic.4' },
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
      treino: { nivel: 'avancado', jogo: 7, caso: 'logica-5#5' },
      pontos: 5,
      enunciado:
        'Na ilha, cada um sempre diz a verdade ou sempre mente. Debinha diz: “Dedé mente”. Dedé diz: “Júlio mente”. Júlio diz: “Debinha e Dedé mentem”. Quem diz a verdade?',
      figura: {
        desenho: 'ine-ilha',
        titulo: 'O que cada um diz',
        descricao:
          'Três moradores da ilha. Debinha diz: Dedé mente. Dedé diz: Júlio mente. Júlio diz: Debinha e Dedé mentem.',
        valores: {
          nomes: ['Debinha', 'Dedé', 'Júlio'],
          falas: ['Dedé mente.', 'Júlio mente.', 'Debinha e Dedé mentem.'],
        },
      },
      alternativas: ['Só a Debinha', 'Só o Dedé', 'Só o Júlio', 'A Debinha e o Júlio', 'Ninguém'],
      certa: 1,
      porques: {
        0: 'Se só a Debinha dissesse a verdade, o Júlio mentiria, e o Dedé, ao dizer “Júlio mente”, diria a verdade.',
        2: 'Se só o Júlio dissesse a verdade, o Dedé mentiria, e a Debinha, ao dizer “Dedé mente”, diria a verdade.',
        3: 'O Júlio diz que a Debinha mente. Os dois não podem dizer a verdade juntos.',
        4: 'Se todos mentissem, “Dedé mente” seria verdade, e a Debinha não mentiria.',
      },
      comoPensar:
        'Teste a Debinha. Se ela diz a verdade, o Dedé mente; então o Júlio diz a verdade, mas o Júlio diz que a Debinha mente: não dá. Então a Debinha mente, o Dedé diz a verdade e o Júlio mente. Confira o Júlio: não é verdade que Debinha e Dedé mentem, então ele mente mesmo. Só o Dedé.',
    },
    {
      tema: 'O que não muda: o resto por 3',
      aula: 18,
      treino: { nivel: 'basico', jogo: 8, caso: 'mo.inventor.paridade.basic.4' },
      pontos: 5,
      enunciado:
        'Debinha tem uma folha. A cada vez, ela pega um pedaço e o corta em 4. Depois de alguns cortes, quantos pedaços ela pode ter?',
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
      tema: 'Descobrir a regra da máquina e voltar',
      aula: 27,
      treino: { nivel: 'intermediario', jogo: 12, caso: 'padroes-recuperacao-1#3' },
      pontos: 5,
      enunciado:
        'A máquina multiplica por um número e depois soma outro, sempre os mesmos. Veja a tabela. Que número entrou para sair 61?',
      figura: {
        desenho: 'arb-maquina',
        titulo: 'A máquina e a tabela',
        descricao:
          'Uma máquina com uma entrada e uma saída. A tabela: entra 2, sai 7; entra 5, sai 16; entra 9, sai 28; entra um número desconhecido, sai 61.',
        valores: { entradas: [2, 5, 9, '?'], saidas: [7, 16, 28, 61] },
      },
      alternativas: ['184', '56', '20', '33', '42'],
      certa: 2,
      porques: {
        0: 'Pôs o 61 para entrar: 3 × 61 + 1. O 61 é o número que saiu.',
        1: 'Viu o 2 virar 7 e achou que a máquina só soma 5. Com o 5 sairia 10, e saiu 16.',
        3: '33 é quanto a saída subiu, de 28 para 61. Na entrada, isso vale 33 ÷ 3 = 11 a mais que 9.',
        4: 'Viu o 9 virar 28 e achou que a máquina só soma 19. Com o 2 sairia 21, e saiu 7.',
      },
      comoPensar:
        'Compare duas colunas: a entrada sobe de 2 para 5, 3 a mais; a saída sobe de 7 para 16, 9 a mais. Cada 1 na entrada vale 3 na saída: a máquina multiplica por 3. Com o 2, isso dá 6, e saiu 7: ela soma 1. Agora volte do 61: tire 1 e fica 60; divida por 3 e dá 20.',
      simbolos: '3 × 20 + 1 = 61',
    },
    {
      tema: 'Contar códigos pela soma dos algarismos',
      aula: 19,
      treino: { nivel: 'basico', jogo: 5, caso: 'mo.inventor.contagem.basic.4' },
      pontos: 5,
      enunciado:
        'O cadeado tem 3 rodas, cada uma de 0 a 9. Debinha só lembra que os três algarismos somam 6. Quantos códigos têm essa soma?',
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
      treino: { nivel: 'avancado', jogo: 20, caso: 'mo.inventor.cubos.advanced.1' },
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
      tema: 'A menor diferença com cartões',
      aula: 7,
      treino: { nivel: 'basico', jogo: 6, caso: 'mo.inventor.extremos.basic.2' },
      pontos: 5,
      enunciado:
        'Use quatro dos cinco cartões para formar dois números de dois algarismos. Qual é a menor diferença possível entre os dois números?',
      figura: {
        desenho: 'cp-cartas',
        titulo: 'Os cinco cartões',
        descricao:
          'Cinco cartões com os números 1, 3, 4, 6 e 8. Embaixo, quatro casas vazias. Legenda: dois números de dois algarismos.',
        valores: {
          cartas: [1, 3, 4, 6, 8],
          vazias: 4,
          legenda: 'dois números de dois algarismos',
        },
      },
      alternativas: ['5', '3', '13', '1', '8'],
      certa: 1,
      porques: {
        0: '5 é 41 − 36. Com o 8 no lugar do 6, o número menor cresce e chega mais perto.',
        2: '13 é 61 − 48. As dezenas 6 e 4 estão longe. Procure duas dezenas vizinhas.',
        3: '1 é a diferença entre os cartões 3 e 4. Falta olhar também as unidades.',
        4: '8 é 46 − 38. Troque a unidade do número maior por uma menor.',
      },
      comoPensar:
        'Dois números ficam perto quando as dezenas são vizinhas. Aqui, só o 3 e o 4 são vizinhos. O número maior começa com 4 e deve ser o menor possível: 41. O número menor começa com 3 e deve ser o maior possível: 38. A diferença é 41 − 38 = 3.',
    },
    {
      tema: 'Três caixas em barras',
      aula: 8,
      treino: { nivel: 'basico', jogo: 12, caso: 'mo.inventor.equacao.basic.3' },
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
