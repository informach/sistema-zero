import type { ProvaDoExplorador } from './tipos'

/**
 * Canguru P adaptado para o Explorador (versão 2): 24 questões autorais em 3 blocos de 8 (3, 4 e 5
 * pontos), no formato do Canguru. A criança não vê pontos nem desconto; ficam no relatório.
 * Os temas seguem o canvas do simulado: o mesmo tema da 1ª fase pode subir um degrau, sempre numa
 * situação nova. A certa aparece 5 vezes em A, B, C e D e 4 vezes em E.
 */
export const ADAPTADO_CANGURU_P: ProvaDoExplorador = {
  arquivo: 'adaptado-canguru-p',
  titulo: 'Canguru P adaptado',
  pausas: [8, 16],
  questoes: [
    // 1–8 · 3 pontos
    {
      tema: 'Centenas: dez dezenas viram uma centena',
      aula: 1,
      treino: { nivel: 'intermediario', jogo: 19, rodada: 3 },
      pontos: 3,
      enunciado: 'Um número tem 3 centenas, 12 dezenas e 5 unidades. Qual é esse número?',
      figura: {
        desenho: 'cp-casas',
        titulo: 'O quadro das casas',
        descricao:
          'Um quadro com três colunas: centenas, dezenas e unidades. Embaixo de cada uma: 3, 12 e 5.',
        valores: { centenas: 3, dezenas: 12, unidades: 5 },
      },
      alternativas: ['3125', '325', '425', '20', '415'],
      certa: 2,
      porques: {
        0: 'Escreveu os números um do lado do outro. 12 dezenas são 120.',
        1: 'Usou só o 2 das 12 dezenas. Dez dezenas fazem mais uma centena.',
        3: 'Somou 3, 12 e 5. Cada número vale conforme a casa.',
        4: 'Contou 11 dezenas. São 12 dezenas: 120.',
      },
      comoPensar:
        '10 dezenas viram 1 centena. Então são 4 centenas, 2 dezenas e 5 unidades: 400 + 20 + 5 = 425.',
    },
    {
      tema: 'Contar dentro de um padrão',
      aula: 2,
      treino: { nivel: 'intermediario', jogo: 2, rodada: 1 },
      pontos: 3,
      enunciado:
        'Os enfeites se repetem: estrela, estrela, lua. Nos 15 primeiros enfeites, quantas estrelas há?',
      figura: {
        desenho: 'cp-padrao',
        titulo: 'Os enfeites pendurados',
        descricao:
          'Seis enfeites numerados de 1 a 6: estrela, estrela, lua, estrela, estrela, lua. Depois, reticências e a pergunta: 15 enfeites, quantas estrelas?',
        valores: {
          ordem: ['estrela', 'estrela', 'lua'],
          mostra: 6,
          legenda: '15 enfeites: quantas estrelas?',
        },
      },
      alternativas: ['10', '5', '15', '8', '7'],
      certa: 0,
      porques: {
        1: '5 são as luas. Cada bloco tem duas estrelas.',
        2: '15 são todos os enfeites, com as luas.',
        3: 'Faltou um bloco: 15 enfeites são 5 blocos de 3.',
        4: 'Dividiu ao meio. Em cada 3 enfeites, 2 são estrelas.',
      },
      comoPensar:
        '15 enfeites são 5 blocos de estrela, estrela, lua. Cada bloco tem 2 estrelas: 2 + 2 + 2 + 2 + 2 = 10.',
    },
    {
      tema: 'Comparar medidas na régua',
      aula: 5,
      treino: { nivel: 'basico', jogo: 5, rodada: 3 },
      pontos: 3,
      enunciado:
        'Na régua, a fita azul vai do 2 ao 9 e a amarela vai do 4 ao 13. Quantos centímetros a amarela tem a mais que a azul?',
      figura: {
        desenho: 'cp-fitas',
        titulo: 'Duas fitas na régua',
        descricao:
          'Uma régua de 0 a 14 centímetros. Em cima dela, a fita azul vai do 2 ao 9 e a fita amarela vai do 4 ao 13.',
        valores: {
          fitas: [
            [2, 9],
            [4, 13],
          ],
          ate: 14,
        },
      },
      alternativas: ['4', '2', '9', '7', '11'],
      certa: 1,
      porques: {
        0: 'Comparou só as pontas, 13 e 9. As fitas não começam no mesmo lugar.',
        2: '9 é o tamanho da amarela.',
        3: '7 é o tamanho da azul.',
        4: 'Mediu do começo da azul até o fim da amarela.',
      },
      comoPensar:
        'A azul vai do 2 ao 9: 7 centímetros. A amarela vai do 4 ao 13: 9 centímetros. A amarela tem 2 a mais.',
    },
    {
      tema: 'Ler um gráfico de barras',
      aula: 8,
      treino: { nivel: 'basico', jogo: 8, rodada: 3 },
      pontos: 3,
      enunciado:
        'O gráfico mostra quantos livros cada um leu. Quem leu o dobro de livros de Debinha?',
      figura: {
        desenho: 'cp-barras',
        titulo: 'O gráfico dos livros',
        descricao:
          'Um gráfico de barras deitadas, com marcas de 0 a 10. Júlio leu 6 livros, Dedé leu 7, Debinha leu 3 e Helena leu 9.',
        valores: {
          nomes: ['Júlio', 'Dedé', 'Debinha', 'Helena'],
          quantos: [6, 7, 3, 9],
          ate: 10,
          legenda: 'livros lidos',
        },
      },
      alternativas: ['Dedé', 'Helena', 'ninguém', 'Debinha', 'Júlio'],
      certa: 4,
      porques: {
        0: 'Dedé leu 7. O dobro de 3 é 6.',
        1: 'Helena leu 9: é o triplo de 3, não o dobro.',
        2: 'Olhe a barra de Júlio: ela chega no 6, que é 3 + 3.',
        3: 'Debinha leu 3. Procure quem leu o dobro disso.',
      },
      comoPensar: 'Debinha leu 3. O dobro de 3 é 3 + 3 = 6. Quem leu 6 foi Júlio.',
    },
    {
      tema: 'O que se vê de cima',
      aula: 3,
      treino: { nivel: 'intermediario', jogo: 3, rodada: 3 },
      pontos: 3,
      enunciado: 'Olhando esta construção bem de cima, quantos quadrados você vê?',
      figura: {
        desenho: 'cp-cubos',
        titulo: 'A construção de cubos',
        descricao:
          'Cubos sobre uma base de 2 fileiras com 3 lugares. Atrás, torres de 3, 1 e 2 cubos. Na frente, duas torres de 1 cubo e um lugar vazio à direita.',
        valores: {
          torres: [
            [3, 1, 2],
            [1, 1, 0],
          ],
        },
      },
      alternativas: ['8', '3', '6', '5', '4'],
      certa: 3,
      porques: {
        0: '8 são todos os cubos. De cima, cada torre aparece uma vez só.',
        1: '3 é a altura da torre mais alta.',
        2: 'Contou o lugar vazio: na frente, à direita, não há torre.',
        4: 'Faltou uma torre. Conte as de trás e as da frente.',
      },
      comoPensar:
        'De cima, cada torre vira um quadrado, seja alta ou baixa. São 3 torres atrás e 2 na frente: 5 quadrados.',
    },
    {
      tema: 'Virar à direita e à esquerda',
      aula: 6,
      treino: { nivel: 'basico', jogo: 6, rodada: 2 },
      pontos: 3,
      enunciado:
        'O robô olha para a direita. Ele vira à esquerda, vira à esquerda de novo e depois vira à direita. Para onde ele olha agora?',
      figura: {
        desenho: 'cp-robo',
        titulo: 'O robô e os comandos',
        descricao:
          'Um robô visto de cima, olhando para a direita. Ao lado, três cartões: 1º vira à esquerda, 2º vira à esquerda, 3º vira à direita.',
        valores: { olha: 'direita', comandos: ['esquerda', 'esquerda', 'direita'] },
      },
      alternativas: [
        { texto: 'para cima', seta: 'cima' },
        { texto: 'para a direita', seta: 'direita' },
        { texto: 'para baixo', seta: 'baixo' },
        { texto: 'para a esquerda', seta: 'esquerda' },
        { texto: 'torto, na diagonal', seta: 'diagonal' },
      ],
      certa: 0,
      porques: {
        1: 'A direita desfaz uma esquerda, mas sobra a outra esquerda.',
        2: 'Virou para o lado errado: quem olha para a direita e vira à esquerda fica olhando para cima.',
        3: 'Essa é depois das duas primeiras viradas. Faltou a última.',
        4: 'Cada virada é um quarto de volta: nunca fica torto.',
      },
      comoPensar:
        'Olhando para a direita, virar à esquerda deixa o robô olhando para cima. Outra esquerda: para a esquerda. A direita volta para cima.',
    },
    {
      tema: 'Números com cartas, sem repetir',
      aula: 7,
      treino: { nivel: 'intermediario', jogo: 7, rodada: 1 },
      pontos: 3,
      enunciado:
        'Com as cartas 1, 3 e 5, a Debinha forma números de dois algarismos, sem repetir carta. Quantos números diferentes ela pode formar?',
      figura: {
        desenho: 'cp-cartas',
        titulo: 'As três cartas',
        descricao:
          'Três cartas com os números 1, 3 e 5 e, embaixo, duas casas vazias para formar o número. Legenda: sem repetir carta.',
        valores: { cartas: [1, 3, 5], vazias: 2, legenda: 'sem repetir carta' },
      },
      alternativas: ['3', '9', '6', '4', '5'],
      certa: 2,
      porques: {
        0: '3 são as cartas.',
        1: 'Contou 11, 33 e 55, mas a carta não pode repetir.',
        3: 'Faltaram os que começam com 5.',
        4: 'Faltou um. Faça a lista começando por cada carta.',
      },
      comoPensar: 'Começando com 1: 13 e 15. Com 3: 31 e 35. Com 5: 51 e 53. São 6 números.',
    },
    {
      tema: 'A unidade de medida',
      aula: 16,
      treino: { nivel: 'basico', jogo: 16, rodada: 3 },
      pontos: 3,
      enunciado:
        'A mesa mede 6 palmos do papai. Um palmo do papai é do tamanho de 2 palmos do Dedé. Quantos palmos do Dedé mede a mesa?',
      figura: {
        desenho: 'cp-palmos',
        titulo: 'A mesa medida em palmos',
        descricao:
          'Uma mesa medida com 6 palmos do papai. Embaixo, 1 palmo do papai é do tamanho de 2 palmos do Dedé.',
        valores: { grandes: 6, cabem: 2, nomeA: 'papai', nomeB: 'Dedé' },
      },
      alternativas: ['3', '6', '8', '12', '4'],
      certa: 3,
      porques: {
        0: 'Dividiu. O palmo do Dedé é menor, então cabe mais vezes.',
        1: 'O palmo do Dedé é menor que o do papai: cabe mais vezes na mesa.',
        2: 'Somou 6 e 2. Cada palmo do papai vira 2 do Dedé.',
        4: 'Tirou 2. Cada palmo do papai vira 2 do Dedé.',
      },
      comoPensar:
        'Cada palmo do papai vale 2 do Dedé. São 6 palmos do papai: 2 + 2 + 2 + 2 + 2 + 2 = 12.',
    },
    // 9–16 · 4 pontos
    {
      tema: 'Juntar tudo e repartir',
      aula: 23,
      treino: { nivel: 'avancado', jogo: 23, rodada: 3 },
      pontos: 4,
      enunciado:
        'Três amigos compraram 5 pacotes com 6 figurinhas cada. Eles vão repartir tudo igualmente. Quantas figurinhas cada um recebe?',
      figura: {
        desenho: 'ano-pacotes',
        titulo: 'Os pacotes e os amigos',
        descricao: 'Cinco pacotes, cada um com o número 6, e três crianças embaixo.',
        valores: { pacotes: 5, cada: 6, amigos: 3 },
      },
      alternativas: ['11', '30', '10', '15', '6'],
      certa: 2,
      porques: {
        0: 'Somou 5 e 6. São 5 pacotes de 6.',
        1: '30 é o total. Falta repartir entre os três.',
        3: 'Repartiu entre 2. São 3 amigos.',
        4: '6 é o que vem em um pacote.',
      },
      comoPensar:
        '5 pacotes de 6 são 30 figurinhas. Repartidas entre 3 amigos, são 10 para cada um: 10 + 10 + 10 = 30.',
    },
    {
      tema: 'Voltar a hora no relógio',
      aula: 28,
      treino: { nivel: 'avancado', jogo: 28, rodada: 1 },
      pontos: 4,
      enunciado:
        'O relógio mostra a hora de agora. O filme acabou há meia hora. A que horas o filme acabou?',
      figura: {
        desenho: 'ano-relogio',
        titulo: 'A hora de agora',
        descricao:
          'Um relógio de ponteiros. O ponteiro pequeno passou um pouco do 4. O ponteiro grande está no 3.',
        valores: { h: 4, m: 15 },
      },
      alternativas: ['4:45', '3:15', '4:00', '3:45', '3:30'],
      certa: 3,
      porques: {
        0: 'Andou meia hora para a frente. O filme acabou antes de agora.',
        1: 'Voltou uma hora inteira. Meia hora são 30 minutos.',
        2: 'Voltou só 15 minutos. Meia hora são 30.',
        4: 'Voltou 45 minutos. Meia hora são 30.',
      },
      comoPensar: 'O relógio marca 4:15. Volte 15 minutos: 4:00. Faltam voltar mais 15: 3:45.',
    },
    {
      tema: 'Grupos iguais e o que sobra',
      aula: 15,
      treino: { nivel: 'basico', jogo: 15, rodada: 3 },
      pontos: 4,
      enunciado:
        'Há 40 ovos para guardar em caixas de 6. Quantas caixas são necessárias para guardar todos os ovos?',
      figura: {
        desenho: 'cp-ovos',
        titulo: 'Os ovos e a caixa',
        descricao:
          'Um cesto de ovos com a legenda 40 ovos e, ao lado, uma caixa vazia com 6 casinhas: cabem 6.',
        valores: { ovos: 40, cabem: 6 },
      },
      alternativas: ['7', '6', '34', '4', '10'],
      certa: 0,
      porques: {
        1: '6 caixas ficam cheias, mas sobram 4 ovos que também precisam de caixa.',
        2: 'Tirou só uma caixa de 6.',
        3: '4 são os ovos que sobram, não as caixas.',
        4: 'Fez caixas de 4. Cada caixa leva 6.',
      },
      comoPensar:
        '6, 12, 18, 24, 30, 36: são 6 caixas cheias e sobram 4 ovos. Eles vão numa 7ª caixa.',
    },
    {
      tema: 'Linhas e colunas sem repetir',
      aula: 32,
      treino: { nivel: 'avancado', jogo: 32, rodada: 2 },
      pontos: 4,
      enunciado:
        'Cada linha e cada coluna tem um sol, uma lua e uma estrela. O que vai no lugar do ponto de interrogação?',
      figura: {
        desenho: 'ano-latino',
        titulo: 'O quadro das figuras',
        descricao:
          'Um quadro de 3 linhas e 3 colunas. Primeira linha: sol e duas casas vazias. Segunda linha: lua e duas casas vazias. Terceira linha: casa vazia, sol e o ponto de interrogação.',
        valores: { casas: ['sol', '-', '-', 'lua', '-', '-', '-', 'sol', '?'] },
      },
      alternativas: [
        { texto: 'sol', forma: 'sol' },
        { texto: 'lua', forma: 'lua' },
        { texto: 'estrela', forma: 'estrela' },
        { texto: 'nuvem', forma: 'nuvem' },
        'não dá para saber',
      ],
      certa: 1,
      porques: {
        0: 'O sol já está nessa linha.',
        2: 'A estrela vai na primeira casa dessa linha: a coluna já tem sol e lua.',
        3: 'A nuvem não está no jogo.',
        4: 'Dá, sim. Comece pela primeira coluna: só falta uma figura.',
      },
      comoPensar:
        'Na primeira coluna há sol e lua: embaixo vai a estrela. A última linha fica com estrela, sol e, no lugar da pergunta, a lua.',
    },
    {
      tema: 'O que é certeza e o que só pode ser',
      aula: 13,
      treino: { nivel: 'intermediario', jogo: 14, rodada: 2 },
      pontos: 4,
      enunciado:
        'Quatro torres têm alturas diferentes. Cada uma tem 3, 4, 5 ou 6 cubos. Qual frase é verdadeira com certeza?',
      figura: {
        desenho: 'ano-torres',
        titulo: 'As torres escondidas',
        descricao:
          'Quatro torres cobertas por panos, cada uma com um ponto de interrogação. Em cima está escrito: alturas diferentes, de 3 a 6 cubos.',
        valores: { torres: 4, legenda: 'Alturas diferentes: 3 a 6 cubos' },
      },
      alternativas: [
        'Duas torres têm 4 cubos.',
        'A maior torre tem 5 cubos.',
        'A primeira torre tem 3 cubos.',
        'As quatro juntas têm 20 cubos.',
        'Uma das torres tem 5 cubos.',
      ],
      certa: 4,
      porques: {
        0: 'As alturas são todas diferentes. Nenhuma se repete.',
        1: 'São quatro alturas diferentes, de 3 a 6. A maior tem 6.',
        2: 'Pode ser, mas não é certeza. A de 3 pode estar em outro lugar.',
        3: '3 + 4 + 5 + 6 são 18.',
      },
      comoPensar:
        'São quatro torres diferentes e só quatro alturas: 3, 4, 5 e 6. Cada altura aparece uma vez. Então uma delas tem 5 cubos.',
    },
    {
      tema: 'O dia da semana no mês',
      aula: 17,
      treino: { nivel: 'basico', jogo: 17, rodada: 3 },
      pontos: 4,
      enunciado: 'O mês começou numa quarta-feira. Em que dia da semana cai o dia 20 desse mês?',
      figura: {
        desenho: 'cp-mes',
        titulo: 'A primeira semana do mês',
        descricao:
          'Os dias da semana de segunda a domingo. O dia 1 é uma quarta; quinta é 2, sexta é 3, sábado é 4 e domingo é 5. Depois, reticências e a pergunta: dia 20?',
        valores: { comeca: 'qua', pergunta: 'dia 20: ?' },
      },
      alternativas: ['terça', 'segunda', 'quarta', 'domingo', 'sexta'],
      certa: 1,
      porques: {
        0: 'Contou 20 dias depois do dia 1. Do dia 1 ao dia 20 são 19 dias.',
        2: 'Quarta cai nos dias 1, 8, 15 e 22.',
        3: 'Domingo é o dia 19. Faltou um dia.',
        4: 'Sexta é o dia 17. Faltam 3 dias.',
      },
      comoPensar:
        'Os dias 1, 8 e 15 são quartas. Depois do 15: quinta 16, sexta 17, sábado 18, domingo 19 e segunda 20.',
    },
    {
      tema: 'O outro lado do espelho',
      aula: 27,
      treino: { nivel: 'basico', jogo: 27, rodada: 1 },
      pontos: 4,
      enunciado:
        'A linha rosa é um espelho. Com o outro lado completo, quantos quadradinhos pintados encostam no espelho, contando os dois lados?',
      figura: {
        desenho: 'ano-espelho',
        titulo: 'A metade da figura',
        descricao:
          'Uma malha com um espelho em pé no meio. Do lado esquerdo há 8 quadradinhos pintados em 4 fileiras. De cima para baixo: 1 que encosta no espelho; 3, com o último encostado no espelho; 2 longe do espelho; 2, com o último encostado no espelho. O lado direito está vazio.',
        valores: { colunas: 4, linhas: 4, pintadas: [3, 5, 6, 7, 8, 9, 14, 15] },
      },
      alternativas: ['3', '8', '16', '4', '6'],
      certa: 4,
      porques: {
        0: '3 são só os deste lado. O espelho repete os 3 do outro lado.',
        1: '8 são todos os pintados deste lado, até os que ficam longe do espelho.',
        2: '16 é a figura inteira. Conte só os que encostam no espelho.',
        3: 'São 4 fileiras, mas uma delas não chega até o espelho.',
      },
      comoPensar:
        'Deste lado, 3 quadradinhos encostam no espelho. Do outro lado, os 3 repetidos também encostam. 3 + 3 = 6.',
    },
    {
      tema: 'Área com um canto recortado',
      aula: 11,
      treino: { nivel: 'basico', jogo: 11, rodada: 3 },
      pontos: 4,
      enunciado:
        'Uma folha quadriculada tem 4 fileiras de 6 quadradinhos. Recortaram um canto de 2 fileiras de 2 quadradinhos. Quantos quadradinhos sobraram?',
      figura: {
        desenho: 'cp-recorte',
        titulo: 'A folha recortada',
        descricao:
          'Uma folha de 6 quadradinhos de comprimento e 4 de altura. No canto de cima, à direita, um pedaço de 2 por 2 quadradinhos foi recortado.',
        valores: { colunas: 6, linhas: 4, corteColunas: 2, corteLinhas: 2 },
      },
      alternativas: ['20', '24', '4', '22', '10'],
      certa: 0,
      porques: {
        1: '24 é a folha inteira, antes do recorte.',
        2: '4 é o pedaço recortado.',
        3: 'Tirou só 2. O canto de 2 por 2 tem 4 quadradinhos.',
        4: 'Somou os lados, 6 e 4. A área conta os quadradinhos de dentro.',
      },
      comoPensar:
        'A folha tem 4 fileiras de 6: 6 + 6 + 6 + 6 = 24 quadradinhos. O canto tem 2 fileiras de 2: 4. Sobram 20.',
    },
    // 17–24 · 5 pontos
    {
      tema: 'Contar sem esquecer, com um par proibido',
      aula: 7,
      treino: { nivel: 'intermediario', jogo: 7, rodada: 3 },
      pontos: 5,
      enunciado:
        'Cada cartão tem um símbolo numa moldura. Há 3 símbolos e 4 molduras. A lua não pode ir na moldura vermelha. Quantos cartões diferentes dá para fazer?',
      figura: {
        desenho: 'cp-molduras',
        titulo: 'Símbolos e molduras',
        descricao:
          'Três símbolos: estrela, lua e sol. Quatro molduras: vermelha, azul, verde e amarela. Embaixo, a lua na moldura vermelha, riscada: não pode.',
        valores: {
          simbolos: ['estrela', 'lua', 'sol'],
          molduras: ['vermelha', 'azul', 'verde', 'amarela'],
          proibido: ['lua', 'vermelha'],
        },
      },
      alternativas: ['12', '11', '7', '9', '8'],
      certa: 1,
      porques: {
        0: 'Esqueceu que a lua não vai na moldura vermelha.',
        2: 'Somou 3 e 4. Cada símbolo vai com cada moldura.',
        3: 'Tirou a moldura vermelha de todos. Só a lua não pode ir nela.',
        4: 'Tirou a lua de todas as molduras. Ela só não vai na vermelha.',
      },
      comoPensar:
        'A estrela e o sol vão nas 4 molduras: 8 cartões. A lua vai em 3 molduras: mais 3. São 11.',
    },
    {
      tema: 'Quem fala a verdade',
      aula: 32,
      treino: { nivel: 'intermediario', jogo: 32, rodada: 3 },
      pontos: 5,
      enunciado:
        'Um dos cinco escondeu a bola. Debinha: "Não fui eu." Dedé: "Foi Debinha." Zappy: "Foi Dedé." Dois dizem a verdade e um mente. Quem escondeu?',
      figura: {
        desenho: 'ano-baloes',
        titulo: 'O que cada um diz',
        descricao:
          'Três balões de fala. Debinha diz: não fui eu. Dedé diz: foi Debinha. Zappy diz: foi Dedé. Helena e Júlio não dizem nada.',
        valores: {
          nomes: ['Debinha', 'Dedé', 'Zappy'],
          falas: ['Não fui eu.', 'Foi Debinha.', 'Foi Dedé.'],
          calados: ['Helena', 'Júlio'],
        },
      },
      alternativas: ['Debinha', 'Zappy', 'Dedé', 'Helena', 'Júlio'],
      certa: 2,
      porques: {
        0: 'Se fosse Debinha, só Dedé diria a verdade. São dois.',
        1: 'Se fosse Zappy, só Debinha diria a verdade. São dois.',
        3: 'Se fosse Helena, só Debinha diria a verdade. São dois.',
        4: 'Se fosse Júlio, só Debinha diria a verdade. São dois.',
      },
      comoPensar:
        'Dedé e Zappy dizem nomes diferentes: um deles mente. Então Debinha diz a verdade, e não foi ela. Quem mente é Dedé. Zappy diz a verdade: foi Dedé.',
    },
    {
      tema: 'O triplo e a troca na balança',
      aula: 9,
      treino: { nivel: 'intermediario', jogo: 9, rodada: 3 },
      pontos: 5,
      enunciado:
        'Um abacaxi pesa o mesmo que 3 maçãs. Uma melancia pesa o mesmo que 2 abacaxis e 1 maçã. Quantas maçãs pesam o mesmo que a melancia?',
      figura: {
        desenho: 'cp-duas-balancas',
        titulo: 'Duas balanças em equilíbrio',
        descricao:
          'Duas balanças equilibradas. Na 1ª, um abacaxi de um lado e 3 maçãs do outro. Na 2ª, uma melancia de um lado e 2 abacaxis e 1 maçã do outro.',
        valores: {
          esquerda1: ['abacaxi'],
          direita1: ['maca', 'maca', 'maca'],
          esquerda2: ['melancia'],
          direita2: ['abacaxi', 'abacaxi', 'maca'],
        },
      },
      alternativas: ['6', '4', '3', '5', '7'],
      certa: 4,
      porques: {
        0: 'Trocou os 2 abacaxis por 6 maçãs, mas esqueceu a maçã que já estava lá.',
        1: 'Somou 3 e 1. São 2 abacaxis, e cada um vale 3 maçãs.',
        2: '3 maçãs pesam só um abacaxi.',
        3: 'Somou 2 e 3. Troque cada abacaxi por 3 maçãs.',
      },
      comoPensar:
        'Troque cada abacaxi por 3 maçãs: 3 + 3 = 6. Com a maçã que já estava lá, são 7 maçãs.',
    },
    {
      tema: 'Toques e intervalos',
      aula: 12,
      treino: { nivel: 'avancado', jogo: 12, rodada: 3 },
      pontos: 5,
      enunciado:
        'Da 1ª à 3ª badalada do sino passam 4 segundos, sempre com o mesmo intervalo. Quantos segundos passam da 1ª à 6ª badalada?',
      figura: {
        desenho: 'cp-badaladas',
        titulo: 'As badaladas do sino',
        descricao:
          'Uma linha do tempo com três sinos igualmente espaçados: a 1ª badalada no segundo 0 e a 3ª no segundo 4. Embaixo, a pergunta: da 1ª à 6ª badalada?',
        valores: { toques: 3, segundos: 4, pergunta: 6 },
      },
      alternativas: ['8', '12', '6', '10', '5'],
      certa: 3,
      porques: {
        0: 'Dobrou os 4 segundos. Mas 3 badaladas têm só 2 intervalos.',
        1: 'Deu 2 segundos para cada badalada. O tempo fica entre elas: são 5 intervalos.',
        2: '6 é o número de badaladas.',
        4: '5 são os intervalos. Cada um dura 2 segundos.',
      },
      comoPensar:
        'Da 1ª à 3ª há 2 intervalos em 4 segundos: cada um dura 2. Da 1ª à 6ª há 5 intervalos: 10 segundos.',
    },
    {
      tema: 'O código das figuras',
      aula: 14,
      treino: { nivel: 'intermediario', jogo: 14, rodada: 3 },
      pontos: 5,
      enunciado:
        'Figuras iguais valem números iguais. Três luas valem 12. Uma lua e dois sóis valem 10. Quanto vale um sol?',
      figura: {
        desenho: 'cp-codigo',
        titulo: 'As contas com figuras',
        descricao:
          'Três contas: lua mais lua mais lua é igual a 12; lua mais sol mais sol é igual a 10; sol é igual a ponto de interrogação.',
        valores: {
          contas: ['lua lua lua = 12', 'lua sol sol = 10', 'sol = ?'],
        },
      },
      alternativas: ['3', '6', '4', '5', '7'],
      certa: 0,
      porques: {
        1: '6 são os dois sóis juntos. Cada um vale a metade.',
        2: '4 é o valor da lua.',
        3: 'Dividiu 10 ao meio, mas a lua também está nessa conta.',
        4: 'Com o sol valendo 7, uma lua e dois sóis passariam de 10.',
      },
      comoPensar:
        'Três luas valem 12: cada lua vale 4. Tirando a lua dos 10, os dois sóis valem 6. Cada sol vale 3.',
    },
    {
      tema: 'Garantir no pior caso',
      aula: 13,
      treino: { nivel: 'basico', jogo: 13, rodada: 3 },
      pontos: 5,
      enunciado:
        'Numa caixa há 4 luvas da mão direita e 4 da esquerda. Sem olhar, quantas luvas é preciso tirar para ter certeza de formar um par?',
      figura: {
        desenho: 'cp-luvas',
        titulo: 'A caixa de luvas',
        descricao: 'Uma caixa com 8 luvas iguais misturadas: 4 da mão direita e 4 da esquerda.',
        valores: { direita: 4, esquerda: 4 },
      },
      alternativas: ['2', '3', '5', '8', '4'],
      certa: 2,
      porques: {
        0: 'Com 2, podem sair duas da mesma mão.',
        1: 'Com 3, podem sair três da mesma mão.',
        3: 'Com 8 dá certo, mas dá com menos.',
        4: 'Com 4, podem sair as 4 da mesma mão.',
      },
      comoPensar:
        'No pior caso, saem primeiro as 4 da mesma mão. A 5ª luva só pode ser da outra mão e forma o par.',
    },
    {
      tema: 'Caminhos que desviam de uma esquina',
      aula: 10,
      treino: { nivel: 'avancado', jogo: 10, rodada: 2 },
      pontos: 5,
      enunciado:
        'Há uma obra numa esquina, e ninguém passa por ela. Andando só para a direita ou para cima, quantos caminhos vão da casa até a escola?',
      figura: {
        desenho: 'cp-malha',
        titulo: 'As ruas até a escola',
        descricao:
          'Uma malha de ruas com 3 quadras para a direita e 2 para cima. A casa fica embaixo, à esquerda, e a escola em cima, à direita. A obra fica na esquina uma quadra à direita e uma para cima da casa.',
        valores: { colunas: 3, linhas: 2, passa: [1, 1], parada: 'obra' },
      },
      alternativas: ['10', '4', '6', '3', '2'],
      certa: 1,
      porques: {
        0: '10 são todos os caminhos, até os que passam pela obra.',
        2: '6 são os caminhos que passam pela obra. Eles não valem.',
        3: 'Contou só os que começam para a direita. Um começa para cima.',
        4: 'Contou só os das beiradas. Há ruas no meio também.',
      },
      comoPensar:
        'Quem começa para a direita anda 2 quadras antes de subir: daí há 3 caminhos. Quem começa para cima sobe tudo e só depois vira: 1 caminho. 3 + 1 = 4.',
    },
    {
      tema: 'Dois passos: tirar a diferença e repartir',
      aula: 4,
      treino: { nivel: 'basico', jogo: 4, rodada: 2 },
      pontos: 5,
      enunciado:
        'O Dedé tem 6 figurinhas a mais que a Debinha. Juntos, eles têm 20. Quantas figurinhas tem o Dedé?',
      figura: {
        desenho: 'cp-duas-barras',
        titulo: 'As barras das figurinhas',
        descricao:
          'Duas barras: a da Debinha e a do Dedé, que é igual à dela e mais 6. Juntas, dão 20.',
        valores: { nomes: ['Debinha', 'Dedé'], extra: 6, total: 20 },
      },
      alternativas: ['7', '14', '10', '13', '26'],
      certa: 3,
      porques: {
        0: '7 são as figurinhas da Debinha.',
        1: 'Tirou as 6 e parou: falta repartir o resto entre os dois.',
        2: 'Dividiu 20 ao meio, mas o Dedé tem 6 a mais.',
        4: 'Somou 20 e 6. Os 20 já são os dois juntos.',
      },
      comoPensar:
        'Tire as 6 a mais: sobram 14, que se repartem igual, 7 e 7. O Dedé tem 7 + 6 = 13.',
    },
  ],
}
