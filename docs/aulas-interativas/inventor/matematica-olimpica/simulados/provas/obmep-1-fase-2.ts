import type { ProvaDoInventor } from './tipos'

/**
 * OBMEP 1 · 2ª fase do Inventor (versão 2): 6 questões em itens. a e b com resposta em número
 * (4 e 6 pontos, corrigidos na hora); c explicado escrevendo, desenhando ou falando (10 pontos, nota
 * do responsável pela rubrica).
 */
export const OBMEP_1_FASE_2: ProvaDoInventor = {
  arquivo: 'obmep-1-fase-2',
  titulo: 'OBMEP 1 · 2ª fase',
  pausas: [2, 4],
  questoes: [
    {
      tipo: 'itens',
      tema: 'A fração do que sobrou, não do total',
      aula: 2,
      treino: { nivel: 'basico', jogo: 1, caso: 'mo.inventor.fracoes.basic.3' },
      enunciado:
        'Debinha tem 120 figurinhas. Primeiro, ela dá um terço delas a Dedé. Depois, dá um quarto das que sobraram a Júlio.',
      figura: {
        desenho: 'in2-barra-fracoes',
        titulo: 'As figurinhas de Debinha e as duas doações',
        descricao:
          'Uma barra inteira com a legenda 120 figurinhas. Embaixo, dois cartões em ordem: primeiro, um terço para Dedé; depois, um quarto do que sobrou para Júlio.',
        valores: {
          total: 120,
          coisa: 'figurinhas',
          primeiro: ['um terço', 'para Dedé'],
          segundo: ['um quarto do', 'que sobrou', 'para Júlio'],
        },
      },
      itens: [
        {
          pergunta: 'Quantas figurinhas sobram depois da primeira doação?',
          resposta: 80,
          unidade: 'figurinhas',
          erros: [
            {
              valor: 40,
              porque: 'Essa é a parte que foi para Dedé. A pergunta é o que ficou com Debinha.',
            },
          ],
          comoPensar:
            'Divida a barra das 120 em 3 partes iguais: cada parte tem 120 ÷ 3 = 40. Uma parte vai para Dedé e ficam 2 partes: 40 + 40 = 80.',
        },
        {
          pergunta: 'Quantas figurinhas sobram depois das duas doações?',
          resposta: 60,
          unidade: 'figurinhas',
          erros: [
            {
              valor: 50,
              porque:
                'Tirou um quarto das 120. O quarto é das 80 que sobraram, não da coleção inteira.',
            },
            {
              valor: 20,
              porque: 'Essa é a parte que foi para Júlio. A pergunta é o que ficou com Debinha.',
            },
          ],
          comoPensar:
            'Agora a barra é a das 80 que sobraram. Dividida em 4 partes iguais, cada uma tem 80 ÷ 4 = 20. Uma vai para Júlio e ficam 3: 20 + 20 + 20 = 60.',
        },
        {
          pergunta:
            'Com qualquer quantidade que dê para dividir assim, sobra a metade da coleção. Explique por quê, com palavras ou barras.',
          respostaModelo:
            'Divido a barra da coleção em 6 partes iguais. Um terço são 2 dessas partes: saem 2 e ficam 4. Um quarto dessas 4 partes é 1 parte: sai 1 e ficam 3. Três partes de seis são a metade da barra. O desenho vale seja qual for a quantidade de figurinhas em cada parte, então serve para qualquer coleção.',
          rubrica: {
            dez: 'Mostra, com a barra em partes iguais (ou em palavras), que ficam 2 terços, que um quarto disso é 1 parte de 6 e que sobram 3 de 6, e diz que o raciocínio não depende da quantidade.',
            seis: 'Testa dois ou mais exemplos (120 dá 60, 60 dá 30) e conclui a metade sem dizer por que vale para todos; ou desenha as barras certas sem chegar à metade.',
            dois: 'Só afirma que sobra a metade, ou repete a conta das 120 figurinhas.',
            zero: 'Em branco, ou diz que não sobra a metade.',
          },
          simbolos: 'Fica 2/3 da coleção e depois 3/4 disso: 2/3 × 3/4 = 6/12 = 1/2.',
        },
      ],
    },
    {
      tipo: 'itens',
      tema: 'Mesas e cadeiras: a regra que nunca dá ímpar',
      aula: 9,
      treino: { nivel: 'basico', jogo: 11, caso: 'padroes-1#2' },
      enunciado:
        'Mesas quadradas são juntadas em fila. Cada mesa tem uma cadeira em cima e uma embaixo, e há uma cadeira em cada ponta da fila.',
      figura: {
        desenho: 'in2-mesas',
        titulo: 'Uma mesa sozinha e três mesas em fila',
        descricao:
          'À esquerda, uma mesa sozinha com 4 cadeiras: uma em cima, uma embaixo e uma em cada lado. À direita, três mesas juntas em fila, com 3 cadeiras em cima, 3 embaixo e uma em cada ponta: 8 cadeiras.',
        valores: { fila: 3 },
      },
      itens: [
        {
          pergunta: 'Quantas cadeiras tem uma fila de 4 mesas?',
          resposta: 10,
          unidade: 'cadeiras',
          erros: [
            {
              valor: 8,
              porque: 'Contou as de cima e as de baixo, mas faltaram as 2 cadeiras das pontas.',
            },
            {
              valor: 16,
              porque:
                'Contou 4 cadeiras em cada mesa, como se estivessem separadas. Na fila, os lados se juntam.',
            },
          ],
          comoPensar:
            'Siga a figura: 1 mesa tem 4 cadeiras, e cada mesa a mais traz 2 (uma em cima, uma embaixo): 4, 6, 8, 10. Ou conte direto: 4 em cima, 4 embaixo e 2 nas pontas, 10.',
        },
        {
          pergunta: 'Quantas mesas tem a fila com 40 cadeiras?',
          resposta: 19,
          unidade: 'mesas',
          erros: [
            {
              valor: 20,
              porque: 'Dividiu 40 por 2, mas 2 das cadeiras ficam nas pontas, não nas mesas.',
            },
            {
              valor: 10,
              porque:
                'Dividiu por 4, como numa mesa sozinha. Na fila, cada mesa tem só 2 cadeiras.',
            },
            {
              valor: 38,
              porque:
                'Tirou as 2 cadeiras das pontas, mas faltou dividir: cada mesa tem uma em cima e uma embaixo.',
            },
          ],
          comoPensar:
            'Tire as 2 cadeiras das pontas: sobram 38. Elas ficam em cima e embaixo, 2 por mesa: 38 ÷ 2 = 19 mesas. Confira: 19 em cima, 19 embaixo e 2 nas pontas, 40.',
          simbolos: '(40 − 2) ÷ 2 = 19.',
        },
        {
          pergunta:
            'Alguma fila acomoda exatamente 35 pessoas, sem sobrar cadeira? Explique como você sabe.',
          respostaModelo:
            'Não. As cadeiras vêm de 2 em 2: duas por mesa (uma em cima, uma embaixo) e duas nas pontas. Por isso toda fila tem um número par de cadeiras: 4, 6, 8, … 34, 36. O 35 é ímpar, fica entre 34 e 36, e sempre sobra uma cadeira.',
          rubrica: {
            dez: 'Responde que não e explica por que o total de cadeiras é sempre par (as cadeiras vêm de 2 em 2).',
            seis: 'Mostra a lista ou a tabela passando de 34 para 36 sem dizer por que nunca dá ímpar.',
            dois: 'Responde só "não".',
            zero: 'Em branco, ou responde "sim".',
          },
          simbolos: 'n mesas têm 2 × n + 2 cadeiras, um número par.',
        },
      ],
    },
    {
      tipo: 'itens',
      tema: 'Quadrado mágico 3 × 3: completar e saber por que o centro é 5',
      aula: 27,
      treino: { nivel: 'basico', jogo: 13, caso: 'mo.inventor.quadrados-magicos.basic.2' },
      enunciado:
        'Os números de 1 a 9 vão nas nove casas de um quadrado 3 × 3, um em cada casa. Cada linha, cada coluna e cada diagonal tem a mesma soma.',
      figura: {
        desenho: 'in2-quadrado-magico',
        titulo: 'O quadrado mágico começado',
        descricao:
          'Um quadrado 3 × 3 com quatro números colocados: 8 no canto de cima à esquerda, 6 no canto de cima à direita, 7 no meio da coluna da direita e 4 no canto de baixo à esquerda. A casa do meio da linha de baixo tem um ponto de interrogação.',
        valores: {
          casas: [
            [8, 0, 6],
            [0, 0, 7],
            [4, 0, 0],
          ],
          marcada: [2, 1],
        },
      },
      itens: [
        {
          pergunta: 'Qual é a soma de cada linha?',
          resposta: 15,
          erros: [
            {
              valor: 45,
              porque:
                'Somou de 1 a 9. Esse é o total das três linhas juntas; cada linha tem a terça parte.',
            },
            {
              valor: 25,
              porque: 'Somou os números já colocados. A soma de uma linha sai do total de 1 a 9.',
            },
          ],
          comoPensar:
            'Some tudo de 1 a 9: 1 + 2 + … + 9 = 45. As três linhas juntas usam as nove casas, uma vez cada, e têm a mesma soma: cada uma tem 45 ÷ 3 = 15.',
        },
        {
          pergunta: 'Qual número vai no meio da linha de baixo?',
          resposta: 9,
          erros: [
            {
              valor: 11,
              porque:
                'Fez 15 − 4, mas a linha de baixo tem mais uma casa vazia, o canto da direita.',
            },
            {
              valor: 2,
              porque: 'Esse é o canto de baixo à direita: 6 + 7 + 2 = 15. Falta mais um passo.',
            },
            {
              valor: 5,
              porque: 'Esse é o centro. A casa marcada fica embaixo dele.',
            },
          ],
          comoPensar:
            'Cada linha soma 15. Na coluna da direita: 6 + 7 = 13, então o canto de baixo é 2. Na linha de baixo: 4 + 2 = 6, então o meio é 15 − 6 = 9. Confira na coluna do meio: 1 + 5 + 9 = 15.',
        },
        {
          pergunta: 'Explique por que o centro tem que ser 5, em qualquer quadrado assim.',
          respostaModelo:
            'Cada linha soma 15. Pelo centro passam quatro linhas: a linha do meio, a coluna do meio e as duas diagonais, que juntas somam 4 × 15 = 60. Nessas quatro linhas aparecem as nove casas: cada uma das oito de fora uma vez e o centro quatro vezes. Então 45 mais três vezes o centro dá 60: três vezes o centro é 15, e o centro é 5.',
          rubrica: {
            dez: 'Usa que cada linha soma 15 e explica, com as quatro linhas que passam pelo centro (ou com os pares de casas opostas pelo centro), por que só o 5 serve.',
            seis: 'Acha a soma 15 e testa números no centro (mostra que 9 ou 1 não dão certo) sem concluir para todos; ou faz a conta das quatro linhas com um erro no fim.',
            dois: 'Só afirma que é 5, ou diz apenas que o 5 é o número do meio de 1 a 9.',
            zero: 'Em branco, ou diz que o centro pode ser outro número.',
          },
          simbolos: '4 × 15 = 45 + 3 × centro, então 3 × centro = 15 e centro = 5.',
        },
      ],
    },
    {
      tipo: 'itens',
      tema: 'Códigos sem letras vizinhas iguais: cada letra a mais dobra',
      aula: 19,
      treino: { nivel: 'basico', jogo: 5, caso: 'mo.inventor.contagem.basic.1' },
      enunciado:
        'Um código usa só as letras A, B e C, que podem se repetir, mas nunca lado a lado: ABA vale, AAB não vale.',
      figura: {
        desenho: 'in2-codigos',
        titulo: 'As letras do código e dois exemplos',
        descricao:
          'Três peças com as letras A, B e C. Embaixo, dois exemplos: o código ABA, marcado como válido, e o código AAB, marcado como não válido, porque tem duas letras A lado a lado.',
        valores: { letras: ['A', 'B', 'C'], vale: 'ABA', naoVale: 'AAB' },
      },
      itens: [
        {
          pergunta: 'Quantos códigos de 2 letras existem?',
          resposta: 6,
          unidade: 'códigos',
          erros: [
            {
              valor: 9,
              porque: 'Contou também AA, BB e CC, que têm letras iguais lado a lado.',
            },
            {
              valor: 3,
              porque: 'Contou AB e BA como um só. A ordem muda o código: são dois diferentes.',
            },
          ],
          comoPensar:
            'Comece por A: AB e AC. Por B: BA e BC. Por C: CA e CB. São 3 começos com 2 jeitos cada: 6 códigos.',
        },
        {
          pergunta:
            'Quantos códigos de 3 letras existem? Se ajudar, rabisque uma árvore na figura.',
          resposta: 12,
          unidade: 'códigos',
          erros: [
            {
              valor: 27,
              porque: 'Contou todos, inclusive os que têm letras iguais lado a lado, como AAB.',
            },
            {
              valor: 18,
              porque:
                'Pôs 3 letras depois de cada código de 2. A nova não pode repetir a vizinha: são só 2.',
            },
          ],
          comoPensar:
            'Faça a árvore a partir do A: AB vira ABA e ABC; AC vira ACA e ACB. São 4 códigos começando com A. Com B e com C também são 4: 4 + 4 + 4 = 12.',
          simbolos: '3 × 2 × 2 = 12.',
        },
        {
          pergunta:
            'Explique, com palavras, por que cada letra a mais dobra a quantidade de códigos.',
          respostaModelo:
            'Pego um código pronto e ponho mais uma letra no fim. Ela só precisa ser diferente da última letra do código, então sobram sempre 2 letras. Assim cada código vira 2 códigos novos, todos diferentes: a quantidade dobra. Por isso vai 3, 6, 12, 24…',
          rubrica: {
            dez: 'Diz que cada código tem exatamente 2 jeitos de continuar (qualquer letra menos a última) e que, por isso, a quantidade dobra a cada letra.',
            seis: 'Mostra a árvore ou a lista 3, 6, 12 e percebe que dobra, sem dizer por que são sempre 2 escolhas.',
            dois: 'Só afirma que dobra ou que "multiplica por 2".',
            zero: 'Em branco, ou diz que não dobra (por exemplo, que triplica).',
          },
          simbolos: 'Com 1, 2, 3, 4 letras: 3, 3 × 2, 3 × 2 × 2, 3 × 2 × 2 × 2.',
        },
      ],
    },
    {
      tipo: 'itens',
      tema: 'Dominós no tabuleiro sem dois cantos: a cor que não muda',
      aula: 18,
      treino: { nivel: 'basico', jogo: 8, caso: 'mo.inventor.paridade.basic.3' },
      enunciado:
        'Um tabuleiro 4 × 4 é pintado como o de xadrez. Tiram-se os dois cantos opostos, ambos claros: de cima à esquerda e de baixo à direita. Um dominó cobre duas casas vizinhas.',
      figura: {
        desenho: 'in2-xadrez-cantos',
        titulo: 'O tabuleiro sem dois cantos e um dominó',
        descricao:
          'Um tabuleiro 4 × 4 com casas claras e escuras alternadas, como o de xadrez. Os cantos de cima à esquerda e de baixo à direita, ambos claros, foram tirados. Ao lado, um dominó cobrindo duas casas vizinhas.',
        valores: {
          lado: 4,
          tirados: [
            [0, 0],
            [3, 3],
          ],
        },
      },
      itens: [
        {
          pergunta: 'Quantas casas claras sobraram?',
          resposta: 6,
          unidade: 'casas',
          erros: [
            {
              valor: 8,
              porque: 'Contou as claras do tabuleiro inteiro. Os dois cantos tirados eram claros.',
            },
            {
              valor: 7,
              porque: 'Tirou um canto só das claras. Os dois cantos opostos têm a mesma cor.',
            },
          ],
          comoPensar:
            'O tabuleiro tem 16 casas: 8 claras e 8 escuras. Os dois cantos tirados são claros: 8 − 2 = 6 claras. As escuras continuam 8.',
        },
        {
          pergunta: 'Colocando 6 dominós sem sobrepor, quantas casas escuras ficam descobertas?',
          resposta: 2,
          unidade: 'casas',
          erros: [
            {
              valor: 0,
              porque: 'Cada dominó cobre só uma casa escura: 6 dominós cobrem 6 das 8 escuras.',
            },
            {
              valor: 1,
              porque:
                'Pensou que as 2 casas que sobram têm cores diferentes. Mas as 6 claras já foram cobertas.',
            },
          ],
          comoPensar:
            'Casas vizinhas têm cores diferentes, então cada dominó cobre uma clara e uma escura. Seis dominós cobrem 6 claras e 6 escuras. Das 8 escuras, ficam 8 − 6 = 2 descobertas.',
        },
        {
          pergunta: 'Explique por que os dominós nunca cobrem tudo o que sobrou.',
          respostaModelo:
            'Cada dominó cobre duas casas vizinhas, e casas vizinhas têm cores diferentes: todo dominó cobre uma clara e uma escura. Sobraram 14 casas, então seriam 7 dominós, cobrindo 7 claras e 7 escuras. Mas só sobraram 6 claras e 8 escuras. Faltam claras: sempre ficam 2 escuras sem cobrir.',
          rubrica: {
            dez: 'Diz que cada dominó cobre uma clara e uma escura e que, como sobraram 6 claras e 8 escuras, sempre ficam escuras descobertas.',
            seis: 'Conta 6 claras e 8 escuras e diz que não dá, sem ligar à cor das duas casas do dominó; ou tenta arrumações e mostra que sobram 2 casas, sem o porquê geral.',
            dois: 'Só responde que não dá, ou diz apenas "porque tiraram os cantos".',
            zero: 'Em branco, ou diz que dá para cobrir.',
          },
          simbolos: '7 dominós cobririam 7 claras e 7 escuras; sobraram 6 claras e 8 escuras.',
        },
      ],
    },
    {
      tipo: 'itens',
      tema: 'Cantos recortados: a área muda e o contorno não',
      aula: 12,
      treino: { nivel: 'basico', jogo: 17, caso: 'medidas-recuperacao-2#3' },
      enunciado:
        'Um retângulo numa malha tem 10 quadradinhos de comprimento e 8 de altura. De cada um dos quatro cantos, recorta-se um pedaço de 2 quadradinhos de comprimento e 1 de altura.',
      figura: {
        desenho: 'in2-recortes',
        titulo: 'O retângulo com os quatro cantos recortados',
        descricao:
          'Um retângulo quadriculado de 10 quadradinhos de comprimento e 8 de altura. Em cada canto, um pedaço de 2 quadradinhos deitados, lado a lado, aparece tracejado: é o que foi recortado.',
        valores: { comprimento: 10, altura: 8, corteComprimento: 2, corteAltura: 1 },
      },
      itens: [
        {
          pergunta: 'Qual era a área do retângulo antes dos recortes?',
          resposta: 80,
          unidade: 'quadradinhos',
          erros: [
            {
              valor: 36,
              porque:
                'Esse é o contorno, a volta do retângulo. A área conta os quadradinhos de dentro.',
            },
            {
              valor: 18,
              porque: 'Somou 10 e 8. A área são 8 fileiras de 10 quadradinhos.',
            },
          ],
          comoPensar: 'São 8 fileiras com 10 quadradinhos cada: 10 × 8 = 80 quadradinhos.',
        },
        {
          pergunta: 'Quantos quadradinhos sobram depois dos quatro recortes?',
          resposta: 72,
          unidade: 'quadradinhos',
          erros: [
            {
              valor: 76,
              porque: 'Tirou 1 quadradinho de cada canto. Cada pedaço tem 2 quadradinhos.',
            },
            {
              valor: 78,
              porque: 'Tirou um pedaço só. São quatro cantos, um pedaço em cada.',
            },
            {
              valor: 64,
              porque: 'Tirou 4 quadradinhos de cada canto. O pedaço tem 1 de altura: são 2.',
            },
          ],
          comoPensar:
            'Cada pedaço recortado tem 2 quadradinhos, e são 4 cantos: 4 × 2 = 8. Sobram 80 − 8 = 72 quadradinhos.',
        },
        {
          pergunta: 'O contorno ficou maior, menor ou igual ao do retângulo? Explique.',
          respostaModelo:
            'Igual. Olho um canto: o recorte tira um pedaço de 2 da borda de cima e um pedaço de 1 da borda do lado. Mas abre dois lados novos, para dentro: um de 2 e um de 1. O que sai da volta é igual ao que entra. Nos quatro cantos é assim, então o contorno continua 10 + 8 + 10 + 8 = 36.',
          rubrica: {
            dez: 'Diz que fica igual e explica, num canto, que os dois lados novos do recorte têm o mesmo tamanho dos dois pedaços de borda tirados (2 e 1).',
            seis: 'Conta o contorno antes e depois (36 e 36) sem dizer por que não muda; ou explica a troca num canto, mas erra a conta final.',
            dois: 'Só responde "igual".',
            zero: 'Em branco, ou diz que o contorno diminuiu (porque a área diminuiu) ou aumentou.',
          },
          simbolos: 'Em cada canto sai 2 + 1 e entra 2 + 1. Contorno: 2 × (10 + 8) = 36.',
        },
      ],
    },
  ],
}
