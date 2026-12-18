import type { ProvaDoConstrutor } from './tipos'

/**
 * Canguru P do Construtor (versão 2), no padrão do canvas do simulado do Construtor: 24 questões
 * autorais em 3 blocos de 8 (3, 4 e 5 pontos), todas com figura e correção sem álgebra. A criança
 * não vê pontos nem desconto; ficam no relatório. Os temas seguem o canvas: o que a 1ª fase já
 * cobre sobe um degrau numa situação nova; as três caixas com o dobro e os sinais que tocam juntos
 * aparecem uma vez cada, com as barras e a linha do tempo desenhadas. A certa aparece 5 vezes em
 * A, B, C e E e 4 vezes em D.
 */
export const CANGURU_P: ProvaDoConstrutor = {
  arquivo: 'canguru-p',
  titulo: 'Canguru P',
  pausas: [8, 16],
  questoes: [
    // 1–8 · 3 pontos
    {
      tema: 'Quantas dezenas cabem num número',
      aula: 19,
      pontos: 3,
      enunciado: 'No cofre há 2350 reais. Quantas notas de 10 reais formam esse mesmo valor?',
      figura: {
        desenho: 'cop-notas',
        titulo: 'O cofre e a nota de 10',
        descricao:
          'Um cofre com 2350 reais e, ao lado, uma nota de 10 reais com a pergunta: quantas notas?',
        valores: { total: '2350 reais', nota: 10, pergunta: 'quantas notas?' },
      },
      alternativas: ['5', '23', '235', '350', '2350'],
      certa: 2,
      porques: {
        0: 'O 5 é só o algarismo das dezenas. As centenas e os milhares também viram notas de 10.',
        1: '23 seriam notas de 100 reais.',
        3: 'Deixou de fora os 2000 reais.',
        4: '2350 seriam notas de 1 real.',
      },
      comoPensar:
        '10 notas de 10 fazem 100 reais. Então 2000 reais são 200 notas, 300 reais são 30 notas e 50 reais são 5 notas: 200 + 30 + 5 = 235.',
    },
    {
      tema: 'A régua que não começa no zero',
      aula: 22,
      pontos: 3,
      enunciado:
        'A régua quebrou e agora começa no 5. O lápis vai do 7 ao 16. Quantos centímetros mede o lápis?',
      figura: {
        desenho: 'cop-regua',
        titulo: 'O lápis na régua quebrada',
        descricao:
          'Uma régua quebrada, com os números de 5 a 18 centímetros. Em cima dela, um lápis que vai do 7 ao 16.',
        valores: { de: 5, ate: 18, inicio: 7, fim: 16 },
      },
      alternativas: ['9', '16', '11', '10', '23'],
      certa: 0,
      porques: {
        1: '16 é onde o lápis termina. Ele não começa no zero.',
        2: 'Contou a partir do começo da régua, o 5. O lápis começa no 7.',
        3: 'Contou os números de 7 a 16. O que se mede são os espaços entre eles.',
        4: 'Somou o começo e o fim. O comprimento é a distância entre os dois.',
      },
      comoPensar:
        'Conte os espaços de 1 cm entre o 7 e o 16: do 7 ao 10 são 3, do 10 ao 16 são 6. O lápis mede 3 + 6 = 9 cm.',
    },
    {
      tema: 'Ler o relógio e somar minutos',
      aula: 2,
      pontos: 3,
      enunciado:
        'O relógio mostra a hora em que o treino começou. Ele durou 50 minutos. A que horas o treino terminou?',
      figura: {
        desenho: 'cop-relogio',
        titulo: 'O relógio do começo do treino',
        descricao:
          'Um relógio de ponteiros: o curto logo depois do 8 e o comprido no 3. Ao lado: durou 50 minutos; terminou a que horas?',
        valores: { hora: 8, minuto: 15, legenda: 'durou 50 minutos', pergunta: 'terminou: ?' },
      },
      alternativas: ['8h65', '9h15', '4h30', '8h53', '9h05'],
      certa: 4,
      porques: {
        0: 'Somou os minutos sem trocar: 65 minutos são 1 hora e 5 minutos.',
        1: 'Somou 1 hora. O treino durou 50 minutos, 10 a menos que uma hora.',
        2: 'Trocou os ponteiros: o curto marca as horas e o comprido, os minutos.',
        3: 'Leu o ponteiro comprido no 3 como 3 minutos. No 3, ele marca 15 minutos.',
      },
      comoPensar:
        'O ponteiro curto passou do 8 e o comprido está no 3: são 8h15. Até as 9h faltam 45 minutos; os 5 que sobram levam a 9h05.',
    },
    {
      tema: 'Padrão que se repete em ciclos',
      aula: 3,
      pontos: 3,
      enunciado:
        'Ana, Bia, Caio, Dedé e Edu escrevem os números em ordem, um de cada vez: Ana escreve 1, Bia 2, e assim por diante. Quem escreve o 48?',
      figura: {
        desenho: 'cop-ciclo',
        titulo: 'Quem escreve cada número',
        descricao:
          'Uma tabela com as colunas Ana, Bia, Caio, Dedé e Edu. Nas linhas: 1 a 5, 6 a 10 e 11 a 15. Depois, reticências e a pergunta: 48, quem?',
        valores: { nomes: ['Ana', 'Bia', 'Caio', 'Dedé', 'Edu'], linhas: 3, pergunta: '48: quem?' },
      },
      alternativas: ['Edu', 'Caio', 'Bia', 'Dedé', 'Ana'],
      certa: 1,
      porques: {
        0: 'O Edu escreve os números da tabuada do 5, como o 45 e o 50. O 48 não está nela.',
        2: 'A Bia escreve o 47: parou um antes.',
        3: 'O Dedé escreve o 49: passou um.',
        4: 'A Ana escreve o 46, que começa a volta depois do 45.',
      },
      comoPensar:
        'A cada volta, o Edu escreve 5, 10, 15, 20… Ele escreve o 45. Depois vêm a Ana com o 46, a Bia com o 47 e o Caio com o 48.',
    },
    {
      tema: 'Ler a escala do gráfico',
      aula: 11,
      pontos: 3,
      enunciado:
        'O gráfico mostra quantos livros a turma leu em cada mês. Quantos livros a turma leu nos quatro meses juntos?',
      figura: {
        desenho: 'cop-colunas',
        titulo: 'Os livros lidos por mês',
        descricao:
          'Um gráfico de colunas de março a junho. A grade tem uma linha a cada 5 livros, com os números 0, 10, 20 e 30. Março chega a 15, abril a 25, maio a 10 e junho a 20.',
        valores: {
          nomes: ['mar', 'abr', 'mai', 'jun'],
          quantos: [15, 25, 10, 20],
          passo: 5,
          rotulo: 10,
          ate: 30,
          legenda: 'livros lidos por mês',
        },
      },
      alternativas: ['14', '60', '25', '70', '80'],
      certa: 3,
      porques: {
        0: 'Contou as linhas da grade. Cada linha vale 5 livros.',
        1: 'Leu 15 como 10 e 25 como 20. A coluna que para entre dois números vale o do meio.',
        2: '25 é só o mês de abril.',
        4: 'Leu 15 como 20 e 25 como 30. A coluna que para entre dois números vale o do meio.',
      },
      comoPensar:
        'As linhas vão de 5 em 5. Março 15, abril 25, maio 10 e junho 20. Juntos: 15 + 25 + 10 + 20 = 70 livros.',
    },
    {
      tema: 'A vista de cima diz a altura das torres',
      aula: 6,
      pontos: 3,
      enunciado:
        'Na vista de cima, cada número diz quantos cubos há na torre. Quantos cubos é preciso tirar para nenhuma torre ficar com mais de 2?',
      figura: {
        desenho: 'vistas',
        titulo: 'A vista de cima das torres',
        descricao:
          'A vista de cima de seis torres de cubos, em duas fileiras. Na de trás: 3, 1 e 2 cubos. Na da frente: 2, 4 e 1.',
        valores: {
          torres: [
            [3, 1, 2],
            [2, 4, 1],
          ],
        },
      },
      alternativas: ['3', '2', '13', '10', '6'],
      certa: 0,
      porques: {
        1: 'Contou as torres altas. A torre de 4 precisa perder 2 cubos.',
        2: '13 são todos os cubos da construção.',
        3: '10 são os cubos que ficam.',
        4: '6 é o número de torres.',
      },
      comoPensar:
        'Só as torres de 3 e de 4 passam de 2. A de 3 perde 1 cubo e a de 4 perde 2: 1 + 2 = 3 cubos.',
    },
    {
      tema: 'Completar pela simetria',
      aula: 7,
      pontos: 3,
      enunciado:
        'Pinte só os quadradinhos que faltam para espelhar o desenho na linha tracejada. Quantos ficarão pintados ao todo?',
      figura: {
        desenho: 'cop-espelho',
        titulo: 'O desenho e o eixo de simetria',
        descricao:
          'Uma malha de 7 colunas e 4 linhas com uma linha tracejada passando pelo meio da coluna do meio. Há 6 quadradinhos pintados: 4 à esquerda da linha e 2 em cima dela, na coluna do meio.',
        valores: {
          colunas: 7,
          linhas: 4,
          eixo: 3,
          pintados: [
            [0, 0],
            [1, 1],
            [2, 1],
            [2, 2],
            [3, 0],
            [3, 3],
          ],
        },
      },
      alternativas: ['12', '6', '10', '8', '4'],
      certa: 2,
      porques: {
        0: 'Dobrou também os da coluna do meio. A linha passa por eles: cada um é o próprio espelho.',
        1: '6 são os que já estão pintados.',
        3: 'Esqueceu os 2 quadradinhos da coluna do meio.',
        4: '4 são só os que ainda vão ser pintados.',
      },
      comoPensar:
        'Os 4 quadradinhos fora da coluna do meio ganham um espelho do outro lado: 4 + 4 = 8. Os 2 da coluna do meio já são o próprio espelho. Ao todo, 8 + 2 = 10.',
    },
    {
      tema: 'Frações do mesmo inteiro',
      aula: 4,
      pontos: 3,
      enunciado:
        'A pizza tem 8 fatias iguais. O Dedé comeu um quarto da pizza e a Debinha, três oitavos. Quantas fatias sobraram?',
      figura: {
        desenho: 'cop-pizza',
        titulo: 'A pizza em 8 fatias',
        descricao: 'Uma pizza redonda cortada em 8 fatias iguais, nenhuma marcada.',
        valores: { fatias: 8 },
      },
      alternativas: ['5', '1', '4', '6', '3'],
      certa: 4,
      porques: {
        0: '5 são as fatias comidas: 2 do Dedé e 3 da Debinha.',
        1: 'Achou que um quarto são 4 fatias. Um quarto de 8 fatias são 2.',
        2: 'Juntou um quarto e três oitavos como 4 oitavos. Um quarto são 2 oitavos.',
        3: 'Tirou só as fatias do Dedé.',
      },
      comoPensar:
        'Um quarto de 8 fatias são 2 fatias. Três oitavos são 3 fatias. Comeram 2 + 3 = 5; sobraram 8 − 5 = 3.',
    },

    // 9–16 · 4 pontos
    {
      tema: 'O lado encostado sai do contorno',
      aula: 8,
      pontos: 4,
      enunciado:
        'Dois retângulos iguais, de 5 cm por 2 cm, são encostados pelo lado de 5 cm. Quantos centímetros tem o contorno da nova figura?',
      figura: {
        desenho: 'cop-retangulos',
        titulo: 'Dois retângulos que vão se encostar',
        descricao:
          'Dois retângulos iguais na malha de 1 cm, de 5 cm por 2 cm, um em cima do outro, com setas mostrando que vão se encostar pelo lado de 5 cm.',
        valores: { largura: 5, altura: 2 },
      },
      alternativas: ['28', '18', '20', '14', '23'],
      certa: 1,
      porques: {
        0: 'Somou os dois contornos. O lado encostado deixa de ser contorno nas duas peças.',
        2: '20 é a área, em quadradinhos de 1 cm.',
        3: '14 é o contorno de um retângulo só.',
        4: 'Tirou o lado encostado só uma vez. Ele estava nos dois contornos.',
      },
      comoPensar:
        'Juntos, eles formam um retângulo de 5 cm por 4 cm. Ande pelo contorno: 5 + 4 + 5 + 4 = 18 cm.',
    },
    {
      tema: 'O caminho mais rápido',
      aula: 10,
      pontos: 4,
      enunciado:
        'Os números dizem quantos minutos leva cada trecho de rua. Qual é o menor tempo para ir da casa até a escola?',
      figura: {
        desenho: 'cop-mapa',
        titulo: 'As ruas até a escola',
        descricao:
          'Um mapa com a casa, a praça, a feira, a banca e a escola. Minutos de cada trecho: casa–praça 4, casa–feira 2, feira–praça 1, praça–escola 5, feira–banca 7, banca–escola 2, praça–banca 2.',
        valores: {
          nomes: ['casa', 'praça', 'feira', 'banca', 'escola'],
          tempos: [4, 2, 1, 5, 7, 2, 2],
        },
      },
      alternativas: ['9', '8', '11', '7', '23'],
      certa: 3,
      porques: {
        0: '9 é o caminho com menos trechos, pela praça. Não é o mais rápido.',
        1: 'Casa, praça, banca e escola dão 8. Passar pela feira chega antes à praça.',
        2: 'Casa, feira, banca e escola: o trecho de 7 minutos é longo.',
        4: 'Somou todos os trechos. Só contam os do caminho.',
      },
      comoPensar:
        'Até a praça, passar pela feira leva 2 + 1 = 3 minutos, menos que 4. Da praça, ir pela banca leva 2 + 2 = 4, menos que 5. Total: 3 + 4 = 7 minutos.',
    },
    {
      tema: 'Combinações pela árvore',
      aula: 9,
      pontos: 4,
      enunciado:
        'A Debinha tem 3 blusas, 2 saias e 2 bonés. Ela sai com uma blusa, uma saia e um boné. De quantos jeitos diferentes ela pode se vestir?',
      figura: {
        desenho: 'arvore-escolhas',
        titulo: 'A árvore das roupas',
        descricao:
          'Uma árvore de escolhas: 3 blusas, cada uma abre 2 saias, e cada saia abre 2 bonés. Só o primeiro galho está aberto; os outros têm reticências.',
        valores: { niveis: [3, 2, 2], nomes: ['blusa', 'saia', 'boné'] },
      },
      alternativas: ['7', '6', '12', '4', '24'],
      certa: 2,
      porques: {
        0: 'Somou as peças. Cada blusa vai com cada saia e cada boné.',
        1: 'Esqueceu os bonés: 6 são só os pares de blusa e saia.',
        3: '4 são só os pares de saia e boné; faltaram as blusas.',
        4: 'Dobrou uma vez a mais. São só 2 bonés.',
      },
      comoPensar:
        'Cada blusa vai com 2 saias: são 6 pares. Cada par vai com 2 bonés: 6 vezes 2 = 12 jeitos.',
    },
    {
      tema: 'O que o resto diz',
      aula: 21,
      pontos: 4,
      enunciado:
        'O Dedé tem 50 figurinhas e cada página do álbum tem 6 espaços. Ele enche uma página de cada vez. Quantas figurinhas faltam para completar a última página?',
      figura: {
        desenho: 'cop-album',
        titulo: 'As figurinhas e o álbum',
        descricao: 'Uma pilha de 50 figurinhas e uma página vazia do álbum com 6 espaços.',
        valores: { figurinhas: 50, espacos: 6 },
      },
      alternativas: ['4', '2', '8', '9', '6'],
      certa: 0,
      porques: {
        1: '2 é o resto: as figurinhas que ficam na última página. Faltam as outras.',
        2: '8 são as páginas cheias.',
        3: '9 são as páginas usadas, contando a última.',
        4: '6 é uma página inteira. A última já tem 2.',
      },
      comoPensar:
        '8 páginas cheias usam 48 figurinhas. Sobram 2 para a 9ª página, que tem 6 espaços: faltam 6 − 2 = 4.',
    },
    {
      tema: 'Quem não está em nenhum grupo',
      aula: 16,
      pontos: 4,
      enunciado:
        'Na turma de 30 alunos, 18 têm cachorro, 10 têm gato e 6 têm os dois. Quantos alunos não têm nem cachorro nem gato?',
      figura: {
        desenho: 'cop-venn',
        titulo: 'Os dois grupos da turma',
        descricao:
          'Um retângulo, a turma de 30, com dois círculos que se cruzam: cachorro e gato. Fora dos círculos, um ponto de interrogação. Embaixo: cachorro 18, gato 10, os dois 6.',
        valores: { nomes: ['cachorro', 'gato'], totais: [18, 10], ambos: 6, total: 30 },
      },
      alternativas: ['2', '22', '12', '4', '8'],
      certa: 4,
      porques: {
        0: 'Tirou 18 e 10 de 30: os 6 que têm os dois foram tirados duas vezes.',
        1: '22 são os que têm cachorro ou gato.',
        2: '12 são os que têm só cachorro.',
        3: '4 são os que têm só gato.',
      },
      comoPensar:
        'Só cachorro: 18 − 6 = 12. Só gato: 10 − 6 = 4. Com os 6 dos dois, são 12 + 4 + 6 = 22 com bicho. Sem nenhum: 30 − 22 = 8.',
    },
    {
      tema: 'Duas porcentagens da mesma base',
      aula: 13,
      pontos: 4,
      enunciado:
        'O muro tem 40 tijolos. A turma pintou 25% dos tijolos de azul e 10% de vermelho. Cada tijolo recebeu no máximo uma cor. Quantos tijolos ficaram sem pintar?',
      figura: {
        desenho: 'cop-muro',
        titulo: 'O muro de 40 tijolos',
        descricao:
          'Um muro de 4 fileiras de 10 tijolos, nenhum pintado. Embaixo: 40 tijolos, 25% azul e 10% vermelho.',
        valores: { colunas: 10, linhas: 4 },
      },
      alternativas: ['14', '26', '5', '65', '30'],
      certa: 1,
      porques: {
        0: '14 são os pintados: 10 azuis e 4 vermelhos.',
        2: 'Tirou 35 tijolos. 25% e 10% são partes de 40, não números de tijolos.',
        3: '65% é a parte sem pintar, não o número de tijolos.',
        4: 'Tirou só os azuis.',
      },
      comoPensar:
        '25% é um quarto: um quarto de 40 são 10 tijolos. 10% é um décimo: 4 tijolos. Pintaram 14; sem pintar: 40 − 14 = 26.',
    },
    {
      tema: 'De um mês para o outro',
      aula: 23,
      pontos: 4,
      enunciado:
        'O dia 1º de março foi um domingo. Março tem 31 dias. Em que dia da semana cai o dia 1º de abril?',
      figura: {
        desenho: 'cp-mes',
        titulo: 'O começo de março',
        descricao:
          'A primeira semana de março: o dia 1 cai no domingo. Embaixo, a pergunta: 1º de abril, que dia?',
        valores: { comeca: 'dom', pergunta: '1º de abril: ?' },
      },
      alternativas: ['domingo', 'terça-feira', 'quinta-feira', 'quarta-feira', 'segunda-feira'],
      certa: 3,
      porques: {
        0: 'Achou que todo mês começa no mesmo dia. 4 semanas são 28 dias; março tem 31.',
        1: 'Contou 30 dias. Março tem 31.',
        2: 'Contou 32 dias: o próprio 1º de março não é um passo.',
        4: 'Contou 29 dias, como se março fosse fevereiro.',
      },
      comoPensar:
        'Do 1º de março ao 1º de abril são 31 dias. 28 dias são 4 semanas e voltam ao domingo; os 3 que sobram levam à quarta-feira.',
    },
    {
      tema: 'Trocar na balança',
      aula: 5,
      pontos: 4,
      enunciado:
        'Na balança 1, 3 bolas pesam o mesmo que 2 blocos. Na balança 2, há 6 blocos. Quantas bolas é preciso pôr no prato vazio para equilibrar?',
      figura: {
        desenho: 'balancas-troca',
        titulo: 'Bolas e blocos',
        descricao:
          'Duas balanças. Na balança 1, 3 bolas azuis equilibram 2 blocos verdes. Na balança 2, há 6 blocos verdes num prato e o outro prato está vazio.',
        valores: {
          esquerda: ['bola', 'quadrado'],
          direita: ['quadrado', 'bola'],
          quantos: [
            [3, 2],
            [6, 0],
          ],
        },
      },
      alternativas: ['4', '6', '9', '12', '18'],
      certa: 2,
      porques: {
        0: 'Fez a troca ao contrário: são 3 bolas para cada 2 blocos.',
        1: 'Trocou bloco por bola, um por um. Um bloco pesa mais que uma bola.',
        3: 'Contou 2 bolas por bloco. Dois blocos valem 3 bolas.',
        4: 'Contou 3 bolas por bloco. Três bolas valem dois blocos.',
      },
      comoPensar:
        '6 blocos são 3 grupos de 2 blocos. Cada grupo pesa o mesmo que 3 bolas: 3 + 3 + 3 = 9 bolas.',
    },

    // 17–24 · 5 pontos
    {
      tema: 'Garantir uma de cada no pior caso',
      aula: 15,
      pontos: 5,
      enunciado:
        'No pote há 6 balas de morango, 4 de uva e 3 de limão. Sem olhar, quantas balas é preciso tirar para ter certeza de uma de cada sabor?',
      figura: {
        desenho: 'cop-pote',
        titulo: 'O pote de balas',
        descricao:
          'Um pote com balas misturadas. Ao lado, a legenda: 6 de morango, 4 de uva e 3 de limão.',
        valores: {
          quantos: [6, 4, 3],
          nomes: ['morango', 'uva', 'limão'],
          cores: ['rosa', 'roxa', 'amarela'],
        },
      },
      alternativas: ['3', '13', '7', '10', '11'],
      certa: 4,
      porques: {
        0: 'Com 3, podem sair todas de morango.',
        1: 'Com 13 dá certo, mas dá com menos.',
        2: 'Com 7, podem sair as 6 de morango e 1 de uva.',
        3: 'Com 10, podem sair só morango e uva.',
      },
      comoPensar:
        'No pior caso saem primeiro as 6 de morango e as 4 de uva: 10 balas, nenhuma de limão. A 11ª só pode ser de limão.',
    },
    {
      tema: 'Contar pelo que falta',
      aula: 9,
      pontos: 5,
      enunciado:
        'O cadeado tem 2 rodinhas, cada uma com os números de 1 a 5. Quantas senhas diferentes têm pelo menos um 5?',
      figura: {
        desenho: 'cop-cadeado',
        titulo: 'O cadeado de duas rodinhas',
        descricao:
          'Um cadeado com 2 rodinhas, cada uma com os números 1, 2, 3, 4 e 5. Ao lado: senha, ponto de interrogação, ponto de interrogação.',
        valores: { numeros: [1, 2, 3, 4, 5], rodinhas: 2 },
      },
      alternativas: ['9', '10', '16', '5', '25'],
      certa: 0,
      porques: {
        1: 'Contou o 55 duas vezes: ele começa e termina com 5.',
        2: '16 são as senhas sem nenhum 5.',
        3: 'Contou só as que começam com 5.',
        4: '25 são todas as senhas.',
      },
      comoPensar:
        'São 5 vezes 5 = 25 senhas. Sem nenhum 5, cada rodinha fica com 4 números: 4 vezes 4 = 16. Com pelo menos um 5: 25 − 16 = 9.',
    },
    {
      tema: 'Provar que é o maior',
      aula: 24,
      pontos: 5,
      enunciado:
        'Os algarismos de um número somam 10, e nenhum algarismo se repete. Qual é o maior número assim?',
      figura: {
        desenho: 'cop-algarismos',
        titulo: 'Os algarismos de 0 a 9',
        descricao:
          'Dez cartas com os algarismos de 0 a 9. Embaixo: os algarismos somam 10, sem repetir; o maior número?',
        valores: { cartas: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] },
      },
      alternativas: ['910', '7210', '4321', '43210', '9100'],
      certa: 3,
      porques: {
        0: 'Começou pelo 9, mas com mais algarismos o número fica maior.',
        1: '7210 tem 4 algarismos. Dá para usar 5.',
        2: 'Faltou o 0 no fim: 43210 é maior.',
        4: 'O 0 se repete.',
      },
      comoPensar:
        'Mais algarismos fazem um número maior. Os 5 menores algarismos, 0, 1, 2, 3 e 4, já somam 10; com 6 algarismos diferentes, a soma passa de 10. Do maior para o menor: 43210.',
    },
    {
      tema: 'O código da conta armada',
      aula: 17,
      pontos: 5,
      enunciado:
        'Na conta do quadro, a estrela e a lua são algarismos diferentes. Quanto vale a estrela mais a lua?',
      figura: {
        desenho: 'cop-conta',
        titulo: 'A conta com figuras',
        descricao:
          'Uma conta armada: estrela e lua formam um número de dois algarismos; embaixo, lua e estrela formam outro. A soma é 132.',
        valores: { a: 'estrela', b: 'lua', resultado: 132 },
      },
      alternativas: ['66', '12', '6', '13', '24'],
      certa: 1,
      porques: {
        0: '66 é a metade de 132. Os dois números não são iguais.',
        2: 'Somou os algarismos de 132.',
        3: 'Leu o 13 do começo do resultado.',
        4: 'Contou cada figura duas vezes. A pergunta é uma estrela mais uma lua.',
      },
      comoPensar:
        'Teste: 57 + 75 = 132, e 5 + 7 = 12. Sempre dá isso: cada figura aparece uma vez nas dezenas e uma nas unidades, então vale 11 vezes ela mesma. 132 é 11 vezes 12.',
    },
    {
      tema: 'Sinais que tocam juntos',
      aula: 3,
      pontos: 5,
      enunciado:
        'Às 9h, o sino e a buzina tocaram juntos. O sino toca a cada 6 minutos; a buzina, a cada 8. Quando tocam juntos pela 2ª vez depois disso?',
      figura: {
        desenho: 'cop-sinais',
        titulo: 'A linha do tempo do sino e da buzina',
        descricao:
          'Uma linha do tempo em minutos depois das 9h, de 0 a 16. O sino toca no 0, no 6 e no 12; a buzina toca no 0, no 8 e no 16. Depois, reticências e um ponto de interrogação.',
        valores: { a: 6, b: 8, passo: 2, ate: 16, nomeA: 'sino', nomeB: 'buzina' },
      },
      alternativas: ['9h24', '9h14', '9h48', '10h36', '10h12'],
      certa: 2,
      porques: {
        0: '9h24 é a 1ª vez depois das 9h. Falta mais uma.',
        1: 'Somou 6 e 8. Eles tocam juntos quando os dois chegam ao mesmo minuto.',
        3: 'Achou que se encontram a cada 48 minutos. Eles se encontram antes, a cada 24.',
        4: 'Contou 3 encontros de 24 minutos. A pergunta é o 2º.',
      },
      comoPensar:
        'Sino: 6, 12, 18, 24 minutos depois das 9h. Buzina: 8, 16, 24. Tocam juntos a cada 24 minutos: às 9h24 e às 9h48.',
    },
    {
      tema: 'Três caixas com o dobro, em barras',
      aula: 18,
      pontos: 5,
      enunciado:
        'A Debinha guardou 42 lápis em três caixas. A do meio tem o dobro da menor, e a maior tem o dobro da do meio. Quantos lápis há na maior?',
      figura: {
        desenho: 'cop-caixas',
        titulo: 'As três caixas em barras',
        descricao:
          'Três linhas de barras iguais: a caixa menor com 1 barra, a do meio com 2 e a maior com 4. Uma chave junta as três: 42.',
        valores: { nomes: ['menor', 'do meio', 'maior'], partes: [1, 2, 4], total: 42 },
      },
      alternativas: ['6', '12', '14', '28', '24'],
      certa: 4,
      porques: {
        0: '6 é a caixa menor.',
        1: '12 é a caixa do meio.',
        2: 'Repartiu 42 em três partes iguais. As caixas são diferentes.',
        3: 'Dobrou a parte igual de 14. Primeiro, descubra quanto vale uma barra.',
      },
      comoPensar:
        'Nas barras, a menor tem 1 parte, a do meio 2 e a maior 4: são 7 partes iguais. 42 dividido por 7 dá 6. A maior tem 4 partes: 6 + 6 + 6 + 6 = 24.',
    },
    {
      tema: 'Montar o cubo pela planificação',
      aula: 6,
      pontos: 5,
      enunciado: 'Com esta planificação, monta-se um cubo. Que número fica na face oposta ao 1?',
      figura: {
        desenho: 'cop-planificacao',
        titulo: 'A planificação do cubo',
        descricao:
          'Seis quadrados numerados. Na fileira do meio, da esquerda para a direita: 2, 3 e 4. O 1 está em cima do 3. Embaixo do 4 está o 5, e à direita do 5 está o 6.',
        valores: {
          casas: [
            [1, 0],
            [0, 1],
            [1, 1],
            [2, 1],
            [2, 2],
            [3, 2],
          ],
          numeros: [1, 2, 3, 4, 5, 6],
        },
      },
      alternativas: ['5', '6', '3', '2', '4'],
      certa: 0,
      porques: {
        1: 'O 6 está longe na planificação, mas vira a tampa do cubo e encosta no 1.',
        2: 'O 3 encosta no 1 na planificação: ficam vizinhos no cubo.',
        3: 'O 2 vira a parede ao lado do 1: os dois dividem uma aresta.',
        4: 'O 4 vira a parede do outro lado do 1: os dois dividem uma aresta.',
      },
      comoPensar:
        'Deixe o 3 no chão. O 1, o 2 e o 4 sobem e viram as paredes de trás, da esquerda e da direita. O 5, preso ao 4, fecha a frente, e o 6 vira a tampa. A frente fica oposta ao fundo: o 5 é oposto ao 1.',
    },
    {
      tema: 'Chance com casos igualmente prováveis',
      aula: 9,
      pontos: 5,
      enunciado:
        'Em cada roleta, as partes têm a mesma chance de sair. A Debinha gira as duas e soma os números. Qual é a chance de a soma dar 4?',
      figura: {
        desenho: 'cop-roletas',
        titulo: 'As duas roletas',
        descricao:
          'Duas roletas com ponteiro. A roleta 1 tem 3 partes iguais: 1, 2 e 3. A roleta 2 tem 2 partes iguais: 1 e 2.',
        valores: {
          roletas: [
            [1, 2, 3],
            [1, 2],
          ],
        },
      },
      alternativas: ['1 em 6', '2 em 6', '1 em 4', '1 em 5', '4 em 6'],
      certa: 1,
      porques: {
        0: 'Achou só o 2 com 2. O 3 com 1 também dá 4.',
        2: 'Tratou as somas 2, 3, 4 e 5 como igualmente prováveis. A soma 3 sai de dois jeitos.',
        3: 'Contou as partes das duas roletas. Os casos são os pares de números.',
        4: '4 em 6 é a chance de a soma não dar 4.',
      },
      comoPensar:
        'Cada número da roleta 1 vai com cada número da roleta 2: são 6 casos, todos com a mesma chance. A soma dá 4 em 2 deles, 2 com 2 e 3 com 1: 2 em 6.',
    },
  ],
}
