import type { ProvaDoConstrutor } from './tipos'

/**
 * Canguru P do Construtor (versão 3), no padrão do canvas do simulado do Construtor: 24 questões
 * autorais em 3 blocos de 8 (3, 4 e 5 pontos), todas com figura e correção sem álgebra. A criança
 * não vê pontos nem desconto; ficam no relatório. Os temas seguem o canvas: o que a 1ª fase já
 * cobre sobe um degrau numa situação nova; as três caixas com o dobro e os sinais que tocam juntos
 * aparecem uma vez cada, com as barras e a linha do tempo desenhadas. Fração de oitavos,
 * porcentagem, chance e contorno com medida ficam nas outras provas: aqui entram a peça que
 * completa, a folha furada, a vista de trás, a fila e o quadro sem repetir. A certa aparece 5 vezes em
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
      aula: 2,
      treino: { nivel: 'basico', jogo: 17, caso: 'mo.construtor.decimal.basic.4' },
      pontos: 3,
      enunciado: 'No cofre há 2.350 reais. Quantas notas de 10 reais formam esse mesmo valor?',
      figura: {
        desenho: 'cop-notas',
        titulo: 'O cofre e a nota de 10',
        descricao:
          'Um cofre com 2.350 reais e, ao lado, uma nota de 10 reais com a pergunta: quantas notas?',
        valores: { total: '2.350 reais', nota: 10, pergunta: 'quantas notas?' },
      },
      alternativas: ['5', '23', '235', '350', '2.350'],
      certa: 2,
      porques: {
        0: 'O 5 é só o algarismo das dezenas. As centenas e os milhares também viram notas de 10.',
        1: '23 seriam notas de 100 reais.',
        3: 'Deixou de fora os 2.000 reais.',
        4: '2.350 seriam notas de 1 real.',
      },
      comoPensar:
        '10 notas de 10 fazem 100 reais. Então 2.000 reais são 200 notas, 300 reais são 30 notas e 50 reais são 5 notas: 200 + 30 + 5 = 235.',
    },
    {
      tema: 'A régua que não começa no zero',
      aula: 36,
      treino: { nivel: 'basico', jogo: 22, caso: 'mo.construtor.regua.basic.3' },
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
      aula: 41,
      treino: { nivel: 'basico', jogo: 2, caso: 'mo.construtor.relogio.basic.2' },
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
      aula: 11,
      treino: { nivel: 'intermediario', jogo: 16, caso: 'padroes-iniciais-3#4' },
      pontos: 3,
      enunciado:
        'Debinha, Dedé, Helena, Júlio e Zappy escrevem os números em ordem, um de cada vez: Debinha escreve 1, Dedé 2, e assim por diante. Quem escreve o 48?',
      figura: {
        desenho: 'cop-ciclo',
        titulo: 'Quem escreve cada número',
        descricao:
          'Uma tabela com as colunas Debinha, Dedé, Helena, Júlio e Zappy. Nas linhas: 1 a 5, 6 a 10 e 11 a 15. Depois, reticências e a pergunta: 48, quem?',
        valores: {
          nomes: ['Debinha', 'Dedé', 'Helena', 'Júlio', 'Zappy'],
          linhas: 3,
          pergunta: '48: quem?',
        },
      },
      alternativas: ['Zappy', 'Helena', 'Dedé', 'Júlio', 'Debinha'],
      certa: 1,
      porques: {
        0: 'Zappy escreve os números da tabuada do 5, como o 45 e o 50. O 48 não está nela.',
        2: 'Dedé escreve o 47: parou um antes.',
        3: 'Júlio escreve o 49: passou um.',
        4: 'Debinha escreve o 46, que começa a volta depois do 45.',
      },
      comoPensar:
        'A cada volta, Zappy escreve 5, 10, 15, 20… Ele escreve o 45. Depois vêm Debinha com o 46, Dedé com o 47 e Helena com o 48.',
    },
    {
      tema: 'Ler a escala do gráfico',
      aula: 43,
      treino: { nivel: 'basico', jogo: 11, caso: 'mo.construtor.dados.basic.1' },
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
      tema: 'Área com metades de quadradinho',
      aula: 37,
      treino: { nivel: 'basico', jogo: 8, caso: 'mo.construtor.area.basic.4' },
      pontos: 3,
      enunciado: 'O barco foi pintado na malha. Quantos quadradinhos tem a área dele?',
      figura: {
        desenho: 'cano-malha-metades',
        titulo: 'O barco na malha',
        descricao:
          'Um barco pintado numa malha quadriculada. O casco tem 4 quadradinhos inteiros e uma metade em cada ponta. A vela tem 1 quadradinho inteiro e 2 metades.',
        valores: {
          colunas: 8,
          linhas: 5,
          inteiros: [
            [3, 2],
            [2, 3],
            [3, 3],
            [4, 3],
            [5, 3],
          ],
          metades: [
            [3, 1, 3],
            [4, 2, 3],
            [1, 3, 1],
            [6, 3, 0],
          ],
          legenda: 'área: quantos quadradinhos?',
        },
      },
      alternativas: ['7', '9', '5', '6', '4'],
      certa: 0,
      porques: {
        1: 'Contou cada metade como um quadradinho inteiro. Duas metades valem um.',
        2: 'Contou só os inteiros. As metades também fazem parte da área.',
        3: 'Juntou só um par de metades. São 4 metades, e elas formam 2 pares.',
        4: '4 são as metades. Faltaram os quadradinhos inteiros.',
      },
      comoPensar:
        'São 5 quadradinhos inteiros e 4 metades. Duas metades fazem um inteiro, então 4 metades fazem 2. A área é 5 + 2 = 7 quadradinhos.',
    },
    {
      tema: 'Completar pela simetria',
      aula: 32,
      treino: { nivel: 'basico', jogo: 37, caso: 'mo.construtor.jogo.basic.37#1' },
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
      tema: 'A peça que completa a figura',
      aula: 33,
      treino: {
        nivel: 'intermediario',
        jogo: 15,
        caso: 'mo.construtor.oficina-pecas.intermediate#2',
      },
      pontos: 3,
      enunciado:
        'Falta uma peça para completar o quadrado de 4 por 4. A peça pode girar. Qual é ela?',
      figura: {
        desenho: 'co-malha-l',
        titulo: 'O quadrado incompleto',
        descricao:
          'Um quadrado de 4 por 4 quadradinhos com um buraco. Faltam os 3 últimos quadradinhos da fileira de cima e o 2º da fileira logo abaixo.',
        valores: {
          celulas: [
            [1, 1],
            [1, 2],
            [3, 2],
            [4, 2],
            [1, 3],
            [2, 3],
            [3, 3],
            [4, 3],
            [1, 4],
            [2, 4],
            [3, 4],
            [4, 4],
          ],
        },
      },
      alternativas: ['fila de 4', 'peça em T', 'peça em Z', 'quadrado de 2 por 2', 'peça em L'],
      certa: 4,
      porques: {
        0: 'Em cima faltam só 3 em fila. O outro que falta está embaixo.',
        1: 'No T, o quadradinho sozinho fica no meio da fila de 3. Aqui ele fica na ponta.',
        2: 'O Z tem duas filas de 2. No buraco há uma fila de 3.',
        3: 'O quadrado tem 2 em cima e 2 embaixo. No buraco são 3 em cima e 1 embaixo.',
      },
      comoPensar:
        'Olhe só o buraco. Em cima faltam 3 em fila. Embaixo falta 1, bem na ponta dessa fila. Uma fila de 3 com mais 1 na ponta é a peça em L.',
    },

    // 9–16 · 4 pontos
    {
      tema: 'Folha dobrada e furada',
      aula: 32,
      treino: { nivel: 'intermediario', jogo: 14, caso: 'composicao-de-figuras-3#2' },
      pontos: 4,
      enunciado:
        'Dedé dobrou uma folha ao meio duas vezes. Depois fez 2 furos nela, longe das dobras. Quantos furos aparecem quando a folha abre?',
      figura: {
        desenho: 'papel-dobrado',
        titulo: 'A folha dobrada duas vezes',
        descricao:
          'Três desenhos em ordem: a folha aberta, a folha dobrada ao meio e a folha dobrada ao meio de novo, com 2 furos. Embaixo, a pergunta: ao abrir, quantos?',
        valores: { dobras: 2, furos: 2 },
      },
      alternativas: ['4', '8', '2', '6', '16'],
      certa: 1,
      porques: {
        0: 'Contou 2 camadas. Com duas dobras, a folha fica com 4 camadas.',
        2: '2 são os furos que se veem na folha dobrada.',
        3: 'Somou as 4 camadas com os 2 furos. Cada furo atravessa as 4 camadas.',
        4: 'Contou 8 camadas. Isso pede três dobras.',
      },
      comoPensar:
        'A primeira dobra faz 2 camadas. A segunda faz 4. Cada furo atravessa as 4 camadas e vira 4 furos. São 4 + 4 = 8.',
    },
    {
      tema: 'O caminho mais rápido',
      aula: 29,
      treino: { nivel: 'intermediario', jogo: 9, caso: 'caminhos-2#1' },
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
      aula: 5,
      treino: { nivel: 'basico', jogo: 9, caso: 'mo.construtor.contagem.basic.2' },
      pontos: 4,
      enunciado:
        'Debinha tem 3 blusas, 2 saias e 2 bonés. Ela sai com uma blusa, uma saia e um boné. De quantos jeitos diferentes ela pode se vestir?',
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
      tema: 'A construção vista de trás',
      aula: 35,
      treino: {
        nivel: 'intermediario',
        jogo: 15,
        caso: 'mo.construtor.oficina-pecas.intermediate#3',
      },
      pontos: 4,
      enunciado:
        'Você vê a construção de frente. Debinha olha por trás. Da esquerda para a direita, que alturas ela vê?',
      figura: {
        desenho: 'cp-cubos',
        titulo: 'A construção vista de frente',
        descricao:
          'Uma construção de cubos com 3 torres de largura e 2 de fundo. De frente, da esquerda para a direita, aparecem alturas de 2, 3 e 1. A palavra frente está escrita embaixo.',
        valores: {
          torres: [
            [2, 1, 1],
            [1, 3, 1],
          ],
        },
      },
      alternativas: ['1, 3 e 2', '2, 3 e 1', '1, 1 e 2', '3, 2 e 1', '2, 4 e 3'],
      certa: 0,
      porques: {
        1: 'Essa é a vista de frente. Por trás, a esquerda e a direita se trocam.',
        2: 'Contou só a fileira de trás. A torre de 3 é mais alta e aparece por cima.',
        3: 'Pôs as alturas em ordem de tamanho. Siga a ordem em que as torres estão.',
        4: 'Somou as duas fileiras. Em cada lugar aparece só a torre mais alta.',
      },
      comoPensar:
        'De frente aparecem 2, 3 e 1. Quem olha por trás vê os mesmos lugares na ordem contrária: 1, 3 e 2. Em cada lugar vale a torre mais alta.',
    },
    {
      tema: 'Somar perto de números redondos',
      aula: 3,
      treino: { nivel: 'basico', jogo: 19, caso: 'mo.construtor.trocas-posicionais.basic.1' },
      pontos: 4,
      enunciado:
        'Três turmas juntaram 2.986, 4.007 e 1.995 tampinhas. A meta da escola é 9.000. Quantas tampinhas ainda faltam para a meta?',
      figura: {
        desenho: 'co2-cartoes',
        titulo: 'As tampinhas das três turmas',
        descricao:
          'Três cartões: turma A, 2.986; turma B, 4.007; turma C, 1.995. Embaixo: para chegar a 9.000 faltam quantas?',
        valores: {
          valores: ['2.986', '4.007', '1.995'],
          legendas: ['turma A', 'turma B', 'turma C'],
          pergunta: 'para 9.000 faltam: ?',
        },
      },
      alternativas: ['26', '19', '8.988', '1.012', '12'],
      certa: 4,
      porques: {
        0: 'Somou 14, 7 e 5. A turma B passou 7 do número redondo: esses 7 ajudam.',
        1: 'Faltam 14 numa turma e 5 na outra, mas as 7 que passaram na turma B ajudam.',
        2: '8.988 é o total das três turmas. A pergunta é quanto falta para 9.000.',
        3: 'Na soma, uma troca ficou para trás. O total passa de 8.900.',
      },
      comoPensar:
        'Pense antes: 3.000 + 4.000 + 2.000 = 9.000. Para 3.000 faltam 14, para 2.000 faltam 5, e a turma B passou 7 de 4.000. 14 + 5 = 19, e 19 − 7 = 12. Confira: o total é 8.988, e 8.988 + 12 = 9.000.',
    },
    {
      tema: 'A fila contada dos dois lados',
      aula: 40,
      treino: { nivel: 'intermediario', jogo: 11, caso: 'mo.construtor.fila.intermediate.2' },
      pontos: 4,
      enunciado:
        'Debinha é a 6ª da frente para trás. Helena é a 4ª de trás para a frente. Entre as duas há 3 pessoas. Quantas pessoas há na fila?',
      figura: {
        desenho: 'fila-duas-pistas',
        titulo: 'A fila de Debinha e Helena',
        descricao:
          'Uma fila de pessoas, da frente para trás. Debinha é a 6ª da frente. Atrás dela vêm 3 pessoas e depois Helena, que é a 4ª de trás. Reticências mostram que há mais pessoas nas pontas.',
        valores: { frente: 6, tras: 4, entre: 3, nomeA: 'Debinha', nomeB: 'Helena' },
      },
      alternativas: ['10', '13', '15', '14', '12'],
      certa: 1,
      porques: {
        0: 'Somou 6 e 4 e esqueceu as 3 pessoas que estão entre as duas.',
        2: 'Contou Debinha e Helena de novo, junto com as pessoas do meio.',
        3: 'Contou uma delas duas vezes. O 6 já conta Debinha, e o 4 já conta Helena.',
        4: 'Contou só 2 pessoas entre as duas. São 3.',
      },
      comoPensar:
        'Da frente até Debinha são 6 pessoas, com ela. Entre as duas há 3. De Helena até o fim são 4, com ela. Juntando: 6 + 3 + 4 = 13.',
    },
    {
      tema: 'De um mês para o outro',
      aula: 42,
      treino: { nivel: 'basico', jogo: 23, caso: 'mo.construtor.calendario.basic.4' },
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
      aula: 13,
      treino: { nivel: 'intermediario', jogo: 1, caso: 'balancas-2#5' },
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
      aula: 10,
      treino: { nivel: 'intermediario', jogo: 19, caso: 'mo.construtor.gavetas.intermediate.4' },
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
      tema: 'Virar e andar no mapa',
      aula: 27,
      treino: { nivel: 'avancado', jogo: 13, caso: 'investigacao.orientacao-espacial#3' },
      pontos: 5,
      enunciado:
        'O robô está na casa C5, olhando para cima do mapa. Ele segue os comandos do quadro, em ordem. Em que casa ele para?',
      figura: {
        desenho: 'cano-mapa-comandos',
        titulo: 'O mapa e os comandos do robô',
        descricao:
          'Um mapa com colunas de A a G e linhas de 1 a 5, com a linha 1 em cima. O robô está na casa C5, com a seta para cima. Os comandos: anda 3, vira à direita, anda 2, vira à direita, anda 2, vira à esquerda, anda 1.',
        valores: {
          colunas: 7,
          linhas: 5,
          robo: [2, 4],
          comandos: [
            'anda 3',
            'vira à direita',
            'anda 2',
            'vira à direita',
            'anda 2',
            'vira à esquerda',
            'anda 1',
          ],
          legenda: 'a seta diz para onde ele olha',
        },
      },
      alternativas: ['F4', 'D4', 'E4', 'F3', 'E5'],
      certa: 0,
      porques: {
        1: 'No fim, o robô olha para baixo do mapa. A esquerda dele aponta para o lado direito do desenho.',
        2: 'Parou antes do último comando. Falta andar 1 casa.',
        3: 'Na descida, contou a casa onde ele já estava. De E2, andar 2 leva a E4.',
        4: 'Esqueceu a última virada e continuou descendo.',
      },
      comoPensar:
        'Siga com o dedo. De C5, 3 para cima: C2. Vira à direita e anda 2: E2. Vira à direita de novo e agora olha para baixo; anda 2: E4. A esquerda de quem desce é o lado direito do mapa; anda 1: F4.',
    },
    {
      tema: 'Provar que é o maior',
      aula: 39,
      treino: { nivel: 'basico', jogo: 24, caso: 'mo.construtor.extremos.basic.4' },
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
      alternativas: ['910', '7.210', '4.321', '43.210', '9.100'],
      certa: 3,
      porques: {
        0: 'Começou pelo 9, mas com mais algarismos o número fica maior.',
        1: '7.210 tem 4 algarismos. Dá para usar 5.',
        2: 'Faltou o 0 no fim: 43.210 é maior.',
        4: 'O 0 se repete.',
      },
      comoPensar:
        'Mais algarismos fazem um número maior. Os 5 menores algarismos, 0, 1, 2, 3 e 4, já somam 10; com 6 algarismos diferentes, a soma passa de 10. Do maior para o menor: 43.210.',
    },
    {
      tema: 'O código da conta armada',
      aula: 14,
      treino: { nivel: 'intermediario', jogo: 3, caso: 'balancas-5#6' },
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
      aula: 12,
      treino: { nivel: 'avancado', jogo: 17, caso: 'mo.construtor.ciclo.advanced.3' },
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
      aula: 24,
      treino: { nivel: 'avancado', jogo: 34, caso: 'mo.construtor.jogo.advanced.34#1' },
      pontos: 5,
      enunciado:
        'Debinha guardou 42 lápis em três caixas. A do meio tem o dobro da menor, e a maior tem o dobro da do meio. Quantos lápis há na maior?',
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
      aula: 34,
      treino: { nivel: 'intermediario', jogo: 38, caso: 'mo.construtor.jogo.intermediate.38#1' },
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
      tema: 'O quadro sem figura repetida',
      aula: 40,
      treino: { nivel: 'intermediario', jogo: 19, caso: 'mo.construtor.dados.intermediate.1' },
      pontos: 5,
      enunciado:
        'Complete o quadro com estrela, lua, sol e coração, sem repetir figura na linha nem na coluna. Que figura fica no lugar do “?”?',
      figura: {
        desenho: 'ano-latino',
        titulo: 'O quadro das quatro figuras',
        descricao:
          'Um quadro de 4 linhas e 4 colunas. Na 1ª linha: coração, vazia, lua, vazia. Na 2ª: vazia, vazia, estrela, ponto de interrogação. Na 3ª: sol, lua, vazia, estrela. A 4ª linha está vazia.',
        valores: {
          casas: [
            'coracao',
            '-',
            'lua',
            '-',
            '-',
            '-',
            'estrela',
            '?',
            'sol',
            'lua',
            '-',
            'estrela',
            '-',
            '-',
            '-',
            '-',
          ],
        },
      },
      alternativas: ['estrela', 'coração', 'sol', 'lua', 'cabe mais de uma'],
      certa: 1,
      porques: {
        0: 'A estrela já está na linha e na coluna do “?”.',
        2: 'O sol da última coluna só pode ficar na 1ª linha. Então ele não serve aqui.',
        3: 'A lua da 2ª linha só pode ficar na 1ª casa. Ali já não cabem coração, sol nem estrela.',
        4: 'Só uma serve. Procure primeiro as casas em que só cabe uma figura.',
      },
      comoPensar:
        'Na 1ª linha faltam estrela e sol. A última coluna já tem estrela: ali vai o sol. Na 2ª linha, a 1ª casa só pode ser lua. Faltam coração e sol, e o sol já está na última coluna. No “?” vai o coração.',
    },
  ],
}
