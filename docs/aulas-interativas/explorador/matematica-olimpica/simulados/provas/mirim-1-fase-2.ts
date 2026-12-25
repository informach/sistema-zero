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
      treino: { nivel: 'intermediario', jogo: 1, rodada: 3 },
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
      treino: { nivel: 'basico', jogo: 2, rodada: 3 },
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
      tema: 'As figuras de 4 lados',
      aula: 26,
      treino: { nivel: 'basico', jogo: 26, rodada: 2 },
      enunciado: 'Quantas destas figuras têm 4 lados?',
      figura: {
        desenho: 'ano-figuras-planas',
        titulo: 'As figuras do mural',
        descricao:
          'Sete figuras: retângulo, triângulo, trapézio, círculo, paralelogramo, quadrado e pentágono.',
        valores: {
          figuras: [
            'retangulo',
            'triangulo',
            'trapezio',
            'circulo',
            'paralelogramo',
            'quadrado',
            'pentagono',
          ],
        },
      },
      alternativas: ['4', '2', '3', '5', '7'],
      certa: 0,
      porques: {
        1: 'Contou só o quadrado e o retângulo. Figura inclinada também pode ter 4 lados.',
        2: 'Faltou uma. Passe o dedo em cada lado e conte.',
        3: 'Uma delas tem 5 lados: é o pentágono.',
        4: '7 são todas as figuras. O círculo nem tem lado reto.',
      },
      comoPensar:
        'Têm 4 lados o retângulo, o trapézio, o paralelogramo e o quadrado. São 4 figuras.',
    },
    {
      tema: 'Fila com duas pistas',
      aula: 4,
      treino: { nivel: 'intermediario', jogo: 4, rodada: 1 },
      enunciado:
        'Na fila, Debinha é a 3ª da frente e Dedé é o 4º de trás. Entre os dois há 2 crianças. Quantas crianças há na fila?',
      figura: {
        desenho: 'fila-duas-pistas',
        titulo: 'A fila',
        descricao:
          'Uma fila com a primeira criança, reticências, Debinha, duas crianças, Dedé, reticências e a última criança. Debinha é a 3ª da frente e Dedé é o 4º de trás.',
        valores: { nomeA: 'Debinha', nomeB: 'Dedé', frente: 3, entre: 2, tras: 4 },
      },
      alternativas: ['7', '8', '10', '11', '9'],
      certa: 4,
      porques: {
        0: 'Somou 3 e 4 e esqueceu as 2 crianças do meio.',
        1: 'Faltou uma. Conte: 2, Debinha, 2, Dedé e mais 3.',
        2: 'Contou um dos dois duas vezes.',
        3: 'Contou Debinha e Dedé duas vezes.',
      },
      comoPensar:
        'Antes de Debinha há 2 crianças. Depois vêm Debinha, 2 crianças, Dedé e mais 3 atrás dele: 2 + 1 + 2 + 1 + 3 = 9.',
    },
    {
      tema: 'Troco completando até a nota',
      aula: 5,
      treino: { nivel: 'intermediario', jogo: 5, rodada: 2 },
      enunciado:
        'A Debinha comprou um lanche de 28 reais e pagou com uma nota de 50 reais. Quanto ela recebeu de troco?',
      figura: {
        desenho: 'troco-nota',
        titulo: 'O preço e a nota',
        descricao:
          'Uma etiqueta de preço com 28 reais e uma nota de 50 reais. Embaixo, a pergunta: troco.',
        valores: { preco: 28, nota: 50 },
      },
      alternativas: ['2', '20', '22', '32', '78'],
      certa: 2,
      porques: {
        0: 'Só completou até 30. Ainda faltam 20 até 50.',
        1: 'Só contou do 30 ao 50. Faltou do 28 ao 30.',
        3: 'Contou uma dezena a mais. Do 30 ao 50 são só 20.',
        4: 'Somou o preço e a nota. Troco é o que falta do 28 até o 50.',
      },
      comoPensar:
        'Complete até a nota: do 28 ao 30 são 2, do 30 ao 50 são 20. O troco é 2 + 20 = 22 reais.',
    },
    {
      tema: 'A metade e a terça parte',
      aula: 24,
      treino: { nivel: 'avancado', jogo: 24, rodada: 2 },
      enunciado:
        'Havia 18 uvas. Dedé comeu a metade. Depois, Debinha comeu a terça parte das que sobraram. Quantas uvas ficaram?',
      figura: {
        desenho: 'ano-uvas',
        titulo: 'As uvas do começo',
        descricao: 'Dezoito uvas em três fileiras de seis.',
        valores: { total: 18, porFileira: 6 },
      },
      alternativas: ['6', '3', '9', '15', '12'],
      certa: 0,
      porques: {
        1: '3 é o que Debinha comeu.',
        2: '9 é o que sobrou depois de Dedé. Falta tirar as de Debinha.',
        3: 'Tirou só as 3 de Debinha. Dedé também comeu.',
        4: 'Tirou a terça parte das 18 e esqueceu a metade de Dedé.',
      },
      comoPensar: 'A metade de 18 é 9: sobraram 9. A terça parte de 9 é 3: 9 menos 3 são 6.',
    },
    {
      tema: 'Um número por três pistas',
      aula: 32,
      treino: { nivel: 'avancado', jogo: 19, rodada: 3 },
      enunciado:
        'O número é ímpar. Ele fica entre 20 e 30. A soma dos algarismos dele é 9. Que número é esse?',
      figura: {
        desenho: 'ano-pistas',
        titulo: 'As três pistas',
        descricao:
          'Três cartões de pista. 1: é ímpar. 2: fica entre 20 e 30. 3: a soma dos algarismos é 9.',
        valores: { pistas: ['é ímpar', 'fica entre 20 e 30', 'a soma dos algarismos é 9'] },
      },
      alternativas: ['18', '29', '36', '27', '25'],
      certa: 3,
      porques: {
        0: '1 + 8 = 9, mas 18 é par e fica antes do 20.',
        1: '29 é ímpar, mas 2 + 9 = 11.',
        2: '3 + 6 = 9, mas 36 é par e passa do 30.',
        4: '25 é ímpar, mas 2 + 5 = 7.',
      },
      comoPensar:
        'Os ímpares entre 20 e 30 são 21, 23, 25, 27 e 29. Só o 27 tem soma 9: 2 + 7 = 9.',
    },
    {
      tema: 'Tabela de duas entradas',
      aula: 8,
      treino: { nivel: 'intermediario', jogo: 31, rodada: 1 },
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
      treino: { nivel: 'intermediario', jogo: 9, rodada: 3 },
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
      tema: 'Cada um com cada um',
      aula: 7,
      treino: { nivel: 'avancado', jogo: 32, rodada: 3 },
      enunciado:
        'Cinco amigos se encontraram. Cada um deu um aperto de mão em cada um dos outros, uma vez só. Quantos apertos de mão foram?',
      figura: {
        desenho: 'ano-baloes',
        titulo: 'Os cinco amigos',
        descricao: 'Cinco amigos em fila: Debinha, Dedé, Zappy, Helena e Júlio.',
        valores: { nomes: [], falas: [], calados: ['Debinha', 'Dedé', 'Zappy', 'Helena', 'Júlio'] },
      },
      alternativas: ['5', '20', '10', '8', '4'],
      certa: 2,
      porques: {
        0: 'Cinco são os amigos. Conte os pares que se cumprimentam.',
        1: 'Contou cada aperto duas vezes: Debinha com Dedé é o mesmo que Dedé com Debinha.',
        3: 'Faltaram pares. Conte um amigo de cada vez.',
        4: '4 são só os apertos de Debinha.',
      },
      comoPensar:
        'Debinha aperta 4 mãos. Dedé ainda aperta 3, Zappy 2 e Helena 1. São 4 + 3 + 2 + 1 = 10.',
    },
    {
      tema: 'Dobrar e furar o papel',
      aula: 27,
      treino: { nivel: 'intermediario', jogo: 27, rodada: 3 },
      enunciado:
        'Uma folha é dobrada ao meio e depois ao meio de novo. Com ela dobrada, fazemos 2 furos. Quantos furos aparecem quando abrimos a folha?',
      figura: {
        desenho: 'papel-dobrado',
        titulo: 'Dobrar e furar',
        descricao:
          'Uma folha quadrada, dobrada ao meio e depois ao meio de novo. Na folha dobrada, 2 furos. Depois, a seta de abrir e um ponto de interrogação.',
        valores: { dobras: 2, furos: 2 },
      },
      alternativas: ['4', '8', '2', '16', '6'],
      certa: 1,
      porques: {
        0: 'Desfez uma dobra só. A folha tem 2 dobras.',
        2: '2 são os furos na folha dobrada. Abra as dobras.',
        3: 'Dobrou uma vez a mais: 2 dobras fazem 4 camadas.',
        4: 'Somou 4 camadas e 2 furos. Cada furo atravessa as 4 camadas.',
      },
      comoPensar:
        'Duas dobras deixam 4 camadas de papel. Cada furo atravessa as 4. São 2 furos: 4 + 4 = 8.',
    },
    {
      tema: 'Figura que cresce',
      aula: 12,
      treino: { nivel: 'intermediario', jogo: 12, rodada: 1 },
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
      tema: 'Litros e mililitros',
      aula: 29,
      treino: { nivel: 'intermediario', jogo: 29, rodada: 3 },
      enunciado:
        'A jarra tem 3 litros de suco. Cada copo leva 500 mililitros. Quantos copos cheios dá para servir?',
      figura: {
        desenho: 'ano-jarra',
        titulo: 'A jarra e o copo',
        descricao: 'Uma jarra com a etiqueta 3 L e um copo com a etiqueta 500 mL.',
        valores: { litros: 3, copo: 500 },
      },
      alternativas: ['3', '2', '5', '6', '12'],
      certa: 3,
      porques: {
        0: '3 são os litros, não os copos.',
        1: '2 copos gastam só 1 litro. São 3 litros.',
        2: '5 copos gastam 2 litros e meio. Ainda sobra suco.',
        4: '12 copos pedem 6 litros.',
      },
      comoPensar:
        '1 litro são 1000 mililitros. Dá para 2 copos: 500 + 500 = 1000. Com 3 litros são 2 + 2 + 2 = 6 copos.',
    },
    {
      tema: 'Código com pistas',
      aula: 14,
      treino: { nivel: 'basico', jogo: 14, rodada: 3 },
      enunciado:
        'Cada figura vale um número. Estrela mais estrela dá 12. Estrela mais lua dá 11. Lua mais sol dá 9. Quanto vale o sol?',
      figura: {
        desenho: 'codigo-pistas',
        titulo: 'As pistas do código',
        descricao:
          'Três pistas: estrela mais estrela é igual a 12; estrela mais lua é igual a 11; lua mais sol é igual a 9. Ao lado, a pergunta: sol é igual a quanto?',
        valores: {
          pistas: ['estrela', 'estrela', 'estrela', 'lua', 'lua', 'sol'],
          totais: [12, 11, 9],
          pergunta: 'sol',
        },
      },
      alternativas: ['4', '5', '6', '3', '9'],
      certa: 0,
      porques: {
        1: '5 é a lua.',
        2: '6 é a estrela.',
        3: 'Usou a estrela no lugar da lua: 6 + 3 = 9.',
        4: '9 é o total da última pista.',
      },
      comoPensar:
        'Estrela mais estrela dá 12: a estrela vale 6. A lua vale 5, porque 6 + 5 = 11. E o sol vale 4, porque 5 + 4 = 9.',
    },
    {
      tema: 'A hora em que começou',
      aula: 28,
      treino: { nivel: 'avancado', jogo: 28, rodada: 1 },
      enunciado:
        'O filme durou 50 minutos e acabou na hora do relógio, de tarde. A que horas ele começou?',
      figura: {
        desenho: 'ano-relogio',
        titulo: 'A hora em que o filme acabou',
        descricao:
          'Um relógio de ponteiros. O ponteiro pequeno passou um pouco do 4. O ponteiro grande está no 2.',
        valores: { h: 4, m: 10 },
      },
      alternativas: ['5:00', '3:50', '3:20', '3:10', '3:40'],
      certa: 2,
      porques: {
        0: 'Andou 50 minutos para a frente. O começo vem antes.',
        1: 'De 3:50 até 4:10 são só 20 minutos.',
        3: 'De 3:10 até 4:10 é uma hora inteira.',
        4: 'De 3:40 até 4:10 são só 30 minutos.',
      },
      comoPensar: 'O relógio marca 4:10. Volte 10 minutos: 4:00. Faltam voltar 40: 3:20.',
    },
  ],
}
